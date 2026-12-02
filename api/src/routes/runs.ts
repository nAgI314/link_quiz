import { randomUUID } from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import type { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import { env } from "../env";
import { conflict, notFound, unprocessable } from "../errors";
import {
  DIFFICULTIES,
  type Difficulty,
  timeLimitFor,
} from "../game/config";
import {
  chooseWeighted,
  type OutcomePattern,
  type OutcomeTrigger,
  triggerFor,
} from "../game/outcome";
import { clampResponseMs, scoreForAnswer } from "../game/scoring";
import { getPlayerBest } from "../services/rankings";
import type {
  AnswerAggregate,
  QuestionForClient,
  RunRecord,
} from "../types";
import { isoDate } from "../types";
import {
  answerSchema,
  createRunSchema,
  finishSchema,
  questionsQuerySchema,
  runIdParamSchema,
} from "../validation";

interface QuestionRow extends RowDataPacket {
  id: number;
  url: string;
  is_safe: number;
  difficulty: number;
  category: string;
  reason: string;
  source_domain: string;
  generation_pattern: string;
}

interface PatternRow extends RowDataPacket {
  id: string;
  trigger_type: OutcomeTrigger;
  result_type: "game_over" | "continue";
  presentation_key: string;
  weight: number;
}

async function getRunForUpdate(
  connection: PoolConnection,
  runId: string,
): Promise<RunRecord> {
  const [rows] = await connection.query<(RunRecord & RowDataPacket)[]>(
    "SELECT * FROM runs WHERE id = ? FOR UPDATE",
    [runId],
  );
  const run = rows[0];
  if (!run) {
    throw notFound("プレイが見つかりません");
  }
  return run;
}

async function countAnswers(
  connection: PoolConnection,
  runId: string,
): Promise<AnswerAggregate> {
  const [rows] = await connection.query<
    (AnswerAggregate & RowDataPacket)[]
  >(
    `SELECT COUNT(*) AS answered_count,
            COALESCE(SUM(score_delta), 0) AS score,
            COALESCE(SUM(is_correct), 0) AS correct_count,
            COALESCE(SUM(response_ms), 0) AS total_answer_ms,
            MIN(response_ms) AS fastest_answer_ms
     FROM answers
     WHERE run_id = ?`,
    [runId],
  );
  const row = rows[0];
  return {
    answered_count: Number(row?.answered_count ?? 0),
    score: Number(row?.score ?? 0),
    correct_count: Number(row?.correct_count ?? 0),
    total_answer_ms: Number(row?.total_answer_ms ?? 0),
    fastest_answer_ms:
      row?.fastest_answer_ms === null || row?.fastest_answer_ms === undefined
        ? null
        : Number(row.fastest_answer_ms),
  };
}

function toClientQuestion(row: QuestionRow): QuestionForClient {
  return {
    id: row.id,
    url: row.url,
    difficulty: row.difficulty,
    category: row.category,
    source_domain: row.source_domain,
    generation_pattern: row.generation_pattern,
  };
}

export function runsRouter(pool: Pool): Router {
  const router = Router();

  const writeLimiter = rateLimit({
    windowMs: env.rateLimit.windowMs,
    limit: env.rateLimit.max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "リクエストが多すぎます。少し待ってから試してください。",
      },
    },
  });

  router.post("/", writeLimiter, async (req, res) => {
    const body = createRunSchema.parse(req.body);
    const difficulty = body.difficulty as Difficulty;
    const playerId = body.player_id ?? randomUUID();
    const runId = randomUUID();
    const now = new Date();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      await connection.query(
        `INSERT INTO players (id, nickname, created_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE nickname = ?`,
        [playerId, body.nickname, now, body.nickname],
      );
      await connection.query(
        `INSERT INTO runs (id, player_id, difficulty, started_at)
         VALUES (?, ?, ?, ?)`,
        [runId, playerId, difficulty, now],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    res.status(201).json({
      run_id: runId,
      player_id: playerId,
      nickname: body.nickname,
      difficulty,
      initial_time_limit_ms: DIFFICULTIES[difficulty].initialMs,
      time_limit_config: {
        initial_ms: DIFFICULTIES[difficulty].initialMs,
        decrement_ms: DIFFICULTIES[difficulty].decrementMs,
        min_ms: DIFFICULTIES[difficulty].minMs,
      },
    });
  });

  router.get("/:runId/questions", async (req, res) => {
    const { runId } = runIdParamSchema.parse(req.params);
    const query = questionsQuerySchema.parse(req.query);
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      const run = await getRunForUpdate(connection, runId);
      if (run.status !== "playing") {
        throw conflict(
          "RUN_NOT_PLAYING",
          "このプレイはすでに終了しています",
        );
      }

      const [rows] = await connection.query<QuestionRow[]>(
        `SELECT q.id, q.url, q.is_safe, q.difficulty, q.category, q.reason,
                q.source_domain, q.generation_pattern
         FROM questions q
         WHERE q.difficulty = ?
           AND q.status = 'active'
           AND NOT EXISTS (
             SELECT 1 FROM run_questions rq
             WHERE rq.run_id = ? AND rq.question_id = q.id
           )
         ORDER BY RAND()
         LIMIT ?`,
        [run.difficulty, runId, query.limit],
      );

      if (rows.length > 0) {
        const servedAt = new Date();
        const placeholders = rows.map(() => "(?, ?, ?)").join(", ");
        const values = rows.flatMap((row) => [runId, row.id, servedAt]);
        await connection.query(
          `INSERT IGNORE INTO run_questions (run_id, question_id, served_at)
           VALUES ${placeholders}`,
          values,
        );
      }

      await connection.commit();
      res.json({
        run_id: runId,
        questions: rows.map(toClientQuestion),
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  });

  router.post("/:runId/answers", writeLimiter, async (req, res) => {
    const { runId } = runIdParamSchema.parse(req.params);
    const body = answerSchema.parse(req.body);
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      const run = await getRunForUpdate(connection, runId);
      if (run.status !== "playing") {
        throw conflict(
          "RUN_NOT_PLAYING",
          "このプレイはすでに終了しています",
        );
      }

      const [wrongRows] = await connection.query<RowDataPacket[]>(
        "SELECT id FROM answers WHERE run_id = ? AND is_correct = FALSE LIMIT 1",
        [runId],
      );
      if (wrongRows.length > 0) {
        throw conflict("GAME_OVER", "このプレイはゲームオーバーです");
      }

      const [questionRows] = await connection.query<QuestionRow[]>(
        `SELECT q.id, q.url, q.is_safe, q.difficulty, q.category, q.reason,
                q.source_domain, q.generation_pattern
         FROM run_questions rq
         JOIN questions q ON q.id = rq.question_id
         WHERE rq.run_id = ? AND rq.question_id = ?`,
        [runId, body.question_id],
      );
      const question = questionRows[0];
      if (!question) {
        throw conflict(
          "QUESTION_NOT_SERVED",
          "この問題は配信されていません",
        );
      }

      const [answeredRows] = await connection.query<RowDataPacket[]>(
        "SELECT id FROM answers WHERE run_id = ? AND question_id = ? LIMIT 1",
        [runId, body.question_id],
      );
      if (answeredRows.length > 0) {
        throw conflict("ALREADY_ANSWERED", "この問題は回答済みです");
      }

      const timeLimitMs = timeLimitFor(
        run.difficulty as Difficulty,
        run.correct_count,
      );
      if (body.response_ms > timeLimitMs + 5_000) {
        throw unprocessable(
          "INVALID_RESPONSE_TIME",
          "回答時間が制限時間を超えています",
        );
      }
      const responseMs = clampResponseMs(body.response_ms, timeLimitMs);
      const isSafe = Boolean(question.is_safe);
      const isCorrect =
        (body.action === "open" && isSafe) ||
        (body.action === "danger" && !isSafe);
      const trigger = triggerFor(isSafe, body.action);

      let outcome: OutcomePattern | null = null;
      if (trigger) {
        const [patterns] = await connection.query<PatternRow[]>(
          `SELECT id, trigger_type, result_type, presentation_key, weight
           FROM outcome_patterns
           WHERE trigger_type = ? AND enabled = TRUE`,
          [trigger],
        );
        outcome = chooseWeighted(patterns);
      }

      const scoreDelta = isCorrect
        ? scoreForAnswer(timeLimitMs, responseMs)
        : 0;
      const correctCount = run.correct_count + (isCorrect ? 1 : 0);
      const nextTimeLimitMs = timeLimitFor(
        run.difficulty as Difficulty,
        correctCount,
      );

      await connection.query(
        `INSERT INTO answers
           (run_id, question_id, action, is_correct, response_ms,
            outcome_pattern, score_delta, answered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          runId,
          body.question_id,
          body.action,
          isCorrect,
          responseMs,
          outcome?.id ?? null,
          scoreDelta,
          new Date(),
        ],
      );

      await connection.query(
        `UPDATE runs
         SET score = score + ?,
             correct_count = correct_count + ?,
             total_answer_ms = total_answer_ms + ?,
             fastest_answer_ms = LEAST(COALESCE(fastest_answer_ms, ?), ?)
         WHERE id = ?`,
        [scoreDelta, isCorrect ? 1 : 0, responseMs, responseMs, responseMs, runId],
      );

      await connection.commit();

      res.json({
        correct: isCorrect,
        is_safe: isSafe,
        reason: question.reason,
        score_delta: scoreDelta,
        score: run.score + scoreDelta,
        correct_count: correctCount,
        next_time_limit_ms: nextTimeLimitMs,
        outcome_pattern: outcome
          ? {
              id: outcome.id,
              presentation_key: outcome.presentation_key,
              result_type: outcome.result_type,
            }
          : null,
        game_over: !isCorrect,
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  });

  router.post("/:runId/finish", async (req, res) => {
    const { runId } = runIdParamSchema.parse(req.params);
    const body = finishSchema.parse(req.body);
    const connection = await pool.getConnection();

    let finishedRun: RunRecord;
    let aggregate: AnswerAggregate;
    let timeoutQuestion: {
      id: number;
      url: string;
      is_safe: boolean;
      reason: string;
    } | null = null;

    try {
      await connection.beginTransaction();
      const run = await getRunForUpdate(connection, runId);
      const needsUpdate = run.status === "playing";
      const finishedAt = needsUpdate ? new Date() : run.finished_at;

      if (
        needsUpdate &&
        body.reason === "timeout" &&
        body.question_id !== undefined
      ) {
        const [timeoutRows] = await connection.query<
          (QuestionRow & RowDataPacket)[]
        >(
          `SELECT q.id, q.url, q.is_safe, q.reason
           FROM run_questions rq
           JOIN questions q ON q.id = rq.question_id
           LEFT JOIN answers a ON a.run_id = rq.run_id AND a.question_id = rq.question_id
           WHERE rq.run_id = ? AND rq.question_id = ? AND a.id IS NULL
           LIMIT 1`,
          [runId, body.question_id],
        );
        const row = timeoutRows[0];
        if (!row) {
          throw unprocessable(
            "QUESTION_NOT_OPEN",
            "タイムアウトした問題が見つかりません",
          );
        }
        timeoutQuestion = {
          id: row.id,
          url: row.url,
          is_safe: Boolean(row.is_safe),
          reason: row.reason,
        };
      }

      aggregate = await countAnswers(connection, runId);

      if (needsUpdate) {
        const average =
          aggregate.answered_count > 0
            ? Math.round(
                aggregate.total_answer_ms / aggregate.answered_count,
              )
            : null;
        const status = body.reason === "aborted" ? "aborted" : "finished";

        await connection.query(
          `UPDATE runs
           SET score = ?,
               correct_count = ?,
               total_answer_ms = ?,
               average_answer_ms = ?,
               fastest_answer_ms = ?,
               finished_at = ?,
               status = ?
           WHERE id = ?`,
          [
            aggregate.score,
            aggregate.correct_count,
            aggregate.total_answer_ms,
            average,
            aggregate.fastest_answer_ms,
            finishedAt,
            status,
            runId,
          ],
        );

        finishedRun = {
          ...run,
          score: aggregate.score,
          correct_count: aggregate.correct_count,
          total_answer_ms: aggregate.total_answer_ms,
          average_answer_ms: average,
          fastest_answer_ms: aggregate.fastest_answer_ms,
          finished_at: finishedAt,
          status,
        };
      } else {
        finishedRun = run;
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    let rank: number | null = null;
    let isPersonalBest = false;
    if (finishedRun.status === "finished") {
      const best = await getPlayerBest(
        pool,
        finishedRun.difficulty as Difficulty,
        finishedRun.player_id,
      );
      if (best) {
        isPersonalBest = best.runId === finishedRun.id;
        rank = isPersonalBest && best.rank <= 100 ? best.rank : null;
      }
    }

    const playTimeMs =
      finishedRun.finished_at === null
        ? null
        : Math.max(
            0,
            new Date(finishedRun.finished_at).getTime() -
              new Date(finishedRun.started_at).getTime(),
          );

    res.json({
      run_id: finishedRun.id,
      reason: body.reason,
      difficulty: finishedRun.difficulty,
      status: finishedRun.status,
      score: finishedRun.score,
      correct_count: finishedRun.correct_count,
      answered_count: aggregate.answered_count,
      average_answer_ms: finishedRun.average_answer_ms,
      fastest_answer_ms: finishedRun.fastest_answer_ms,
      total_answer_ms: finishedRun.total_answer_ms,
      play_time_ms: playTimeMs,
      rank,
      is_personal_best: isPersonalBest,
      game_clear: body.reason === "cleared",
      timeout_question: timeoutQuestion,
      finished_at: isoDate(finishedRun.finished_at),
    });
  });

  return router;
}

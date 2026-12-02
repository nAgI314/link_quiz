import type { Pool, RowDataPacket } from "mysql2/promise";
import type { Difficulty } from "../game/config";
import { isoDate } from "../types";

interface BestRunRow extends RowDataPacket {
  id: string;
  score: number;
  correct_count: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  finished_at: Date | null;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface RankingRow extends RowDataPacket {
  id: string;
  player_id: string;
  nickname: string;
  score: number;
  correct_count: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  finished_at: Date | null;
  rank: number;
}

export interface PlayerBest {
  runId: string;
  rank: number;
  score: number;
  correctCount: number;
  averageAnswerMs: number | null;
  fastestAnswerMs: number | null;
  finishedAt: string | null;
}

export interface RankingEntry {
  rank: number;
  player_id: string;
  nickname: string;
  score: number;
  correct_count: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  achieved_at: string | null;
  is_self: boolean;
}

const NULL_AVERAGE = 2_147_483_647;

async function findPlayerBestRun(
  pool: Pool,
  difficulty: Difficulty,
  playerId: string,
): Promise<BestRunRow | null> {
  const [rows] = await pool.query<BestRunRow[]>(
    `SELECT id, score, correct_count, average_answer_ms, fastest_answer_ms, finished_at
     FROM runs
     WHERE player_id = ? AND difficulty = ? AND status = 'finished'
     ORDER BY score DESC, correct_count DESC,
              COALESCE(average_answer_ms, ${NULL_AVERAGE}) ASC,
              finished_at ASC, id ASC
     LIMIT 1`,
    [playerId, difficulty],
  );
  return rows[0] ?? null;
}

export async function getPlayerBest(
  pool: Pool,
  difficulty: Difficulty,
  playerId: string,
): Promise<PlayerBest | null> {
  const best = await findPlayerBestRun(pool, difficulty, playerId);
  if (!best) {
    return null;
  }

  const average = best.average_answer_ms ?? NULL_AVERAGE;
  const [counts] = await pool.query<CountRow[]>(
    `WITH best AS (
       SELECT r.id, r.player_id, r.score, r.correct_count, r.average_answer_ms, r.finished_at,
              ROW_NUMBER() OVER (
                PARTITION BY r.player_id
                ORDER BY r.score DESC, r.correct_count DESC,
                         COALESCE(r.average_answer_ms, ${NULL_AVERAGE}) ASC,
                         r.finished_at ASC, r.id ASC
              ) AS rn
       FROM runs r
       WHERE r.difficulty = ? AND r.status = 'finished'
     )
     SELECT COUNT(*) AS total
     FROM best
     WHERE rn = 1 AND (
       score > ? OR
       (score = ? AND correct_count > ?) OR
       (score = ? AND correct_count = ? AND COALESCE(average_answer_ms, ${NULL_AVERAGE}) < ?) OR
       (score = ? AND correct_count = ? AND COALESCE(average_answer_ms, ${NULL_AVERAGE}) = ? AND finished_at < ?) OR
       (score = ? AND correct_count = ? AND COALESCE(average_answer_ms, ${NULL_AVERAGE}) = ? AND finished_at = ? AND id < ?)
     )`,
    [
      difficulty,
      best.score,
      best.score,
      best.correct_count,
      best.score,
      best.correct_count,
      average,
      best.score,
      best.correct_count,
      average,
      best.finished_at,
      best.score,
      best.correct_count,
      average,
      best.finished_at,
      best.id,
    ],
  );

  return {
    runId: best.id,
    rank: Number(counts[0]?.total ?? 0) + 1,
    score: best.score,
    correctCount: best.correct_count,
    averageAnswerMs: best.average_answer_ms,
    fastestAnswerMs: best.fastest_answer_ms,
    finishedAt: isoDate(best.finished_at),
  };
}

export async function getRanking(
  pool: Pool,
  difficulty: Difficulty,
  limit: number,
  playerId?: string,
): Promise<{
  entries: RankingEntry[];
  selfBest: RankingEntry | null;
  totalPlayers: number;
}> {
  const [rows] = await pool.query<RankingRow[]>(
    `WITH best AS (
       SELECT r.id, r.player_id, r.score, r.correct_count, r.average_answer_ms,
              r.fastest_answer_ms, r.finished_at,
              ROW_NUMBER() OVER (
                PARTITION BY r.player_id
                ORDER BY r.score DESC, r.correct_count DESC,
                         COALESCE(r.average_answer_ms, ${NULL_AVERAGE}) ASC,
                         r.finished_at ASC, r.id ASC
              ) AS rn
       FROM runs r
       WHERE r.difficulty = ? AND r.status = 'finished'
     ), ranked AS (
       SELECT b.id, b.player_id, p.nickname, b.score, b.correct_count,
              b.average_answer_ms, b.fastest_answer_ms, b.finished_at,
              ROW_NUMBER() OVER (
                ORDER BY b.score DESC, b.correct_count DESC,
                         COALESCE(b.average_answer_ms, ${NULL_AVERAGE}) ASC,
                         b.finished_at ASC, b.id ASC
              ) AS \`rank\`
       FROM best b
       JOIN players p ON p.id = b.player_id
       WHERE b.rn = 1
     )
     SELECT * FROM ranked
     ORDER BY \`rank\`
     LIMIT ?`,
    [difficulty, limit],
  );

  const [totals] = await pool.query<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM (
       SELECT r.player_id
       FROM runs r
       WHERE r.difficulty = ? AND r.status = 'finished'
       GROUP BY r.player_id
     ) players_in_ranking`,
    [difficulty],
  );

  const entries: RankingEntry[] = rows.map((row) => ({
    rank: Number(row.rank),
    player_id: row.player_id,
    nickname: row.nickname,
    score: row.score,
    correct_count: row.correct_count,
    average_answer_ms: row.average_answer_ms,
    fastest_answer_ms: row.fastest_answer_ms,
    achieved_at: isoDate(row.finished_at),
    is_self: playerId !== undefined && row.player_id === playerId,
  }));

  let selfBest: RankingEntry | null = null;
  if (playerId) {
    const best = await getPlayerBest(pool, difficulty, playerId);
    if (best) {
      selfBest = {
        rank: best.rank,
        player_id: playerId,
        nickname: entries.find((entry) => entry.is_self)?.nickname ?? "",
        score: best.score,
        correct_count: best.correctCount,
        average_answer_ms: best.averageAnswerMs,
        fastest_answer_ms: best.fastestAnswerMs,
        achieved_at: best.finishedAt,
        is_self: true,
      };
      if (!selfBest.nickname) {
        const [nicknameRows] = await pool.query<
          (RowDataPacket & { nickname: string })[]
        >("SELECT nickname FROM players WHERE id = ? LIMIT 1", [playerId]);
        selfBest.nickname = nicknameRows[0]?.nickname ?? "";
      }
    }
  }

  return {
    entries,
    selfBest,
    totalPlayers: Number(totals[0]?.total ?? 0),
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "../analytics/ga";
import { api, ApiClientError } from "../api/client";
import type {
  AnswerAction,
  Difficulty,
  FinishReason,
  FinishResponse,
  Question,
} from "../api/types";
import { audio } from "../audio/AudioEngine";
import { OutcomeArt } from "../components/OutcomeArt";
import { TimerBar } from "../components/TimerBar";
import { DIFFICULTY_LABEL, formatScore } from "../utils/format";
import { highlightUrl } from "../utils/urlHighlight";

type Phase =
  | "loading"
  | "playing"
  | "answering"
  | "correct"
  | "failure"
  | "paused"
  | "error";

interface FailureState {
  pattern: string;
  reason: string | null;
  isSafe: boolean | null;
  url: string | null;
  category: string;
  sourceDomain: string;
}

interface GameScreenProps {
  nickname: string;
  difficulty: Difficulty;
  playerId: string;
  onFinish: (result: FinishResponse) => void;
  onExit: () => void;
}

function failureCopy(pattern: string): { title: string; description: string } {
  switch (pattern) {
    case "hacked":
      return {
        title: "ハッキングされました",
        description: "危険なURLを開いてしまいました。偽サイトは見た目がそっくりです。",
      };
    case "acquitted":
      return {
        title: "リンクが悲しんでいます",
        description: "安全なURLを疑ってしまいました。リンクは何も悪くないのに。",
      };
    case "neurotic":
      return {
        title: "疑いすぎかもしれません",
        description: "安全なURLを開かないと判断しました。迷ったら綴りをよく見ましょう。",
      };
    case "timeout":
      return {
        title: "時間切れ",
        description: "制限時間内に回答できませんでした。判断を急ぎすぎても危険です。",
      };
    default:
      return {
        title: "ゲームオーバー",
        description: "URLの判定を間違えました。",
      };
  }
}

export function GameScreen({
  nickname,
  difficulty,
  playerId,
  onFinish,
  onExit,
}: GameScreenProps) {
  const [phase, setPhaseState] = useState<Phase>("loading");
  const [current, setCurrent] = useState<Question | null>(null);
  const [limitMs, setLimitMs] = useState(10_000);
  const [remainingMs, setRemainingMs] = useState(10_000);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastGain, setLastGain] = useState<number | null>(null);
  const [failure, setFailure] = useState<FailureState | null>(null);
  const [pendingResult, setPendingResult] = useState<FinishResponse | null>(
    null,
  );
  const [finishError, setFinishError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const phaseRef = useRef<Phase>("loading");
  const runIdRef = useRef<string | null>(null);
  const queueRef = useRef<Question[]>([]);
  const refillPromiseRef = useRef<Promise<void> | null>(null);
  const currentRef = useRef<Question | null>(null);
  const deadlineRef = useRef(0);
  const remainingRef = useRef(0);
  const pauseStartedAtRef = useRef(0);
  const presentedAtRef = useRef(0);
  const nextLimitRef = useRef(10_000);
  const tickSecondRef = useRef(-1);
  const startedRef = useRef(false);
  const submittingRef = useRef(false);
  const finishRequestedRef = useRef(false);
  const runFinishedRef = useRef(false);
  const advancedRef = useRef(false);
  const finishReasonRef = useRef<{
    reason: FinishReason;
    questionId?: number;
  } | null>(null);
  const pendingResultRef = useRef<FinishResponse | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  const onExitRef = useRef(onExit);
  const pauseStartedRef = useRef(false);
  onFinishRef.current = onFinish;
  onExitRef.current = onExit;

  const setPhase = useCallback((next: Phase): void => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const presentQuestion = useCallback(
    (question: Question, limit: number): void => {
      const now = performance.now();
      currentRef.current = question;
      setCurrent(question);
      setLimitMs(limit);
      setRemainingMs(limit);
      remainingRef.current = limit;
      deadlineRef.current = now + limit;
      presentedAtRef.current = now;
      nextLimitRef.current = limit;
      tickSecondRef.current = -1;
      setLastGain(null);
      setPhase("playing");
    },
    [setPhase],
  );

  const refillQueue = useCallback(async (count: number): Promise<void> => {
    if (!runIdRef.current) {
      return;
    }
    if (refillPromiseRef.current) {
      return refillPromiseRef.current;
    }
    const promise = (async () => {
      try {
        const response = await api.getQuestions(runIdRef.current ?? "", count);
        queueRef.current.push(...response.questions);
      } finally {
        refillPromiseRef.current = null;
      }
    })();
    refillPromiseRef.current = promise;
    return promise;
  }, []);

  const deliverResult = useCallback((result: FinishResponse): void => {
    if (advancedRef.current) {
      return;
    }
    advancedRef.current = true;
    onFinishRef.current(result);
  }, []);

  const finishRun = useCallback(
    async (
      reason: FinishReason,
      questionId?: number,
    ): Promise<FinishResponse | null> => {
      if (finishRequestedRef.current) {
        return pendingResultRef.current;
      }
      const runId = runIdRef.current;
      if (!runId) {
        return null;
      }
      finishRequestedRef.current = true;
      finishReasonRef.current = { reason, questionId };
      setFinishError(null);
      try {
        const result = await api.finish(runId, {
          reason,
          ...(questionId !== undefined ? { question_id: questionId } : {}),
        });
        runFinishedRef.current = true;
        pendingResultRef.current = result;
        setPendingResult(result);
        if (reason === "timeout") {
          const timeout = result.timeout_question;
          if (timeout) {
            setFailure((previous) =>
              previous
                ? {
                    ...previous,
                    reason: timeout.reason,
                    isSafe: timeout.is_safe,
                    url: timeout.url,
                  }
                : previous,
            );
          }
        }
        return result;
      } catch (requestError) {
        const message =
          requestError instanceof ApiClientError
            ? requestError.message
            : "結果の取得に失敗しました";
        setFinishError(message);
        return null;
      }
    },
    [],
  );

  const advance = useCallback(async (): Promise<void> => {
    if (advancedRef.current) {
      return;
    }
    let next = queueRef.current.shift();
    if (!next) {
      try {
        await refillQueue(5);
      } catch {
        setError("次の問題を取得できませんでした。通信環境を確認してください。");
        setPhase("error");
        return;
      }
      next = queueRef.current.shift();
    }

    if (!next) {
      audio.clear();
      setPhase("answering");
      try {
        const result = await api.finish(runIdRef.current ?? "", {
          reason: "cleared",
        });
        runFinishedRef.current = true;
        deliverResult(result);
      } catch (requestError) {
        const message =
          requestError instanceof ApiClientError
            ? requestError.message
            : "結果の取得に失敗しました";
        setError(message);
        setPhase("error");
      }
      return;
    }

    presentQuestion(next, nextLimitRef.current);
    void refillQueue(5).catch(() => undefined);
  }, [deliverResult, presentQuestion, refillQueue, setPhase]);

  const handleTimeout = useCallback((): void => {
    if (phaseRef.current !== "playing" || !currentRef.current) {
      return;
    }
    const question = currentRef.current;
    remainingRef.current = 0;
    setRemainingMs(0);
    setFailure({
      pattern: "timeout",
      reason: null,
      isSafe: null,
      url: question.url,
      category: question.category,
      sourceDomain: question.source_domain,
    });
    audio.timeout();
    setPhase("failure");
    trackEvent("answer_timeout", { difficulty });
    void finishRun("timeout", question.id);
  }, [difficulty, finishRun, setPhase]);

  const timeoutHandlerRef = useRef(handleTimeout);
  timeoutHandlerRef.current = handleTimeout;

  const submit = useCallback(
    async (action: AnswerAction): Promise<void> => {
      if (phaseRef.current !== "playing" || submittingRef.current) {
        return;
      }
      const question = currentRef.current;
      const runId = runIdRef.current;
      if (!question || !runId) {
        return;
      }
      submittingRef.current = true;
      const responseMs = Math.max(
        0,
        Math.round(performance.now() - presentedAtRef.current),
      );
      setPhase("answering");

      try {
        const response = await api.answer(runId, {
          question_id: question.id,
          action,
          response_ms: responseMs,
        });
        setScore(response.score);
        setCorrectCount(response.correct_count);
        nextLimitRef.current = response.next_time_limit_ms;
        trackEvent("answer", {
          difficulty,
          correct: response.correct,
          response_ms: responseMs,
        });

        if (response.correct) {
          setLastGain(response.score_delta);
          audio.correct();
          setPhase("correct");
          advanceTimeoutRef.current = window.setTimeout(() => {
            advanceTimeoutRef.current = null;
            void advance();
          }, 460);
        } else {
          const presentationKey =
            response.outcome_pattern?.presentation_key ??
            (response.is_safe ? "neurotic" : "hacked");
          setFailure({
            pattern: presentationKey,
            reason: response.reason,
            isSafe: response.is_safe,
            url: question.url,
            category: question.category,
            sourceDomain: question.source_domain,
          });
          audio.playOutcome(presentationKey);
          setPhase("failure");
          trackEvent("game_over", {
            difficulty,
            correct_count: response.correct_count,
            pattern: presentationKey,
          });
          void finishRun("game_over");
        }
      } catch (requestError) {
        const message =
          requestError instanceof ApiClientError
            ? requestError.message
            : "回答を送信できませんでした";
        setError(message);
        setPhase("error");
      } finally {
        submittingRef.current = false;
      }
    },
    [advance, difficulty, finishRun, setPhase],
  );

  const pauseGame = useCallback((): void => {
    if (phaseRef.current !== "playing") {
      return;
    }
    const now = performance.now();
    const remaining = Math.max(0, deadlineRef.current - now);
    remainingRef.current = remaining;
    setRemainingMs(remaining);
    pauseStartedAtRef.current = now;
    pauseStartedRef.current = true;
    setPhase("paused");
  }, [setPhase]);

  const resumeGame = useCallback((): void => {
    if (phaseRef.current !== "paused") {
      return;
    }
    const now = performance.now();
    if (pauseStartedRef.current) {
      presentedAtRef.current += now - pauseStartedAtRef.current;
    }
    deadlineRef.current = now + remainingRef.current;
    pauseStartedRef.current = false;
    setPhase("playing");
  }, [setPhase]);

  const goToResult = useCallback((): void => {
    const result = pendingResultRef.current;
    if (!result) {
      return;
    }
    deliverResult(result);
  }, [deliverResult]);

  const retryFinish = useCallback((): void => {
    const stored = finishReasonRef.current;
    if (!stored) {
      return;
    }
    finishRequestedRef.current = false;
    void finishRun(stored.reason, stored.questionId);
  }, [finishRun]);

  const quitToTitle = useCallback((): void => {
    if (advancedRef.current) {
      return;
    }
    advancedRef.current = true;
    runFinishedRef.current = true;
    const runId = runIdRef.current;
    if (runId) {
      finishRequestedRef.current = true;
      void api.finish(runId, { reason: "aborted" }).catch(() => undefined);
    }
    onExitRef.current();
  }, []);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    let cancelled = false;

    const start = async (): Promise<void> => {
      try {
        const run = await api.createRun({
          nickname,
          difficulty,
          player_id: playerId,
        });
        if (cancelled) {
          void api
            .finish(run.run_id, { reason: "aborted" })
            .catch(() => undefined);
          return;
        }
        runIdRef.current = run.run_id;
        nextLimitRef.current = run.initial_time_limit_ms;

        const response = await api.getQuestions(run.run_id, 10);
        if (cancelled) {
          void api
            .finish(run.run_id, { reason: "aborted" })
            .catch(() => undefined);
          return;
        }
        const [first, ...rest] = response.questions;
        if (!first) {
          setError(
            "出題できる問題がありません。問題データを生成してから遊んでください。",
          );
          setPhase("error");
          return;
        }
        queueRef.current = rest;
        presentQuestion(first, run.initial_time_limit_ms);
        if (rest.length <= 5) {
          void refillQueue(5).catch(() => undefined);
        }
        trackEvent("game_start", { difficulty });
      } catch (requestError) {
        if (cancelled) {
          return;
        }
        const message =
          requestError instanceof ApiClientError
            ? requestError.message
            : "ゲームを開始できませんでした";
        setError(message);
        setPhase("error");
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (
        runIdRef.current &&
        !runFinishedRef.current &&
        !finishRequestedRef.current
      ) {
        void api
          .finish(runIdRef.current, { reason: "aborted" })
          .catch(() => undefined);
      }
    };
  }, [difficulty, nickname, playerId, presentQuestion, refillQueue, setPhase]);

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }
    let frame = 0;
    let lastPaint = 0;
    const loop = (now: number): void => {
      const remaining = Math.max(0, deadlineRef.current - performance.now());
      remainingRef.current = remaining;
      const second = Math.ceil(remaining / 1000);
      if (
        remaining < 3100 &&
        second > 0 &&
        second !== tickSecondRef.current
      ) {
        tickSecondRef.current = second;
        audio.tick();
      }
      if (now - lastPaint >= 50 || remaining <= 0) {
        lastPaint = now;
        setRemainingMs(remaining);
      }
      if (remaining <= 0) {
        timeoutHandlerRef.current();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "Escape") {
        if (phaseRef.current === "playing") {
          event.preventDefault();
          pauseGame();
        } else if (phaseRef.current === "paused") {
          event.preventDefault();
          resumeGame();
        }
        return;
      }
      if (phaseRef.current !== "playing" || event.repeat) {
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        void submit("open");
      } else if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
        void submit("danger");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [pauseGame, resumeGame, submit]);

  useEffect(() => {
    return () => {
      advancedRef.current = true;
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
    };
  }, []);

  const copy = failure ? failureCopy(failure.pattern) : null;
  const isSafeAnswer = failure?.isSafe;
  const urlSegments =
    failure?.url !== null && failure?.url !== undefined
      ? highlightUrl(
          failure.url,
          failure.category,
          failure.sourceDomain,
        )
      : [];
  const hasUrlHighlight = urlSegments.some((segment) => segment.highlighted);
  const timerLevel =
    remainingMs <= 3000 ? "danger" : remainingMs <= 5000 ? "warn" : "calm";

  if (phase === "error") {
    return (
      <div className="game-screen game-screen-message">
        <div className="message-panel">
          <p className="eyebrow">ERROR</p>
          <h1>ゲームを続けられませんでした</h1>
          <p>{error ?? "予期しないエラーが発生しました。"}</p>
          <div className="button-row">
            <button type="button" className="button primary" onClick={quitToTitle}>
              タイトルへ戻る
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-screen">
      <div className="game-top">
        <div className="game-hud">
          <div className="hud-cell">
            <span className="hud-label">スコア</span>
            <strong>{formatScore(score)}</strong>
          </div>
          <div className="hud-cell">
            <span className="hud-label">正解</span>
            <strong>{correctCount}</strong>
          </div>
          <div className="hud-cell hud-difficulty">
            <span className="hud-label">難易度</span>
            <strong>{DIFFICULTY_LABEL[difficulty]}</strong>
          </div>
          <button
            type="button"
            className="icon-button pause-button"
            onClick={pauseGame}
            aria-label="一時停止"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
            </svg>
          </button>
        </div>
        <TimerBar remainingMs={remainingMs} limitMs={limitMs} />
      </div>

      <div className="game-main">
        <p className={`game-prompt prompt-${timerLevel}`}>
          このURL、開いて大丈夫？
        </p>
        <button
          type="button"
          className="url-card"
          onClick={() => void submit("open")}
          disabled={phase !== "playing"}
          aria-label="このURLを開くと回答する"
        >
          <span className="url-card-badge">URL</span>
          <span className="url-text">{current?.url ?? "読み込み中"}</span>
          <span className="url-card-action">
            <span className="url-card-action-main">開く</span>
            <span className="url-card-action-sub">タップで回答</span>
          </span>
        </button>
      </div>

      <div className="game-bottom">
        <button
          type="button"
          className="danger-button"
          onClick={() => void submit("danger")}
          disabled={phase !== "playing"}
        >
          <span className="danger-mark">!</span>
          <span>
            <strong>危ない！</strong>
            <small>開かない</small>
          </span>
        </button>
        <p className="game-shortcuts">
          <kbd>Enter</kbd> 開く
          <span aria-hidden="true">/</span>
          <kbd>Space</kbd> 危ない！
          <span aria-hidden="true">/</span>
          <kbd>Esc</kbd> 一時停止
        </p>
      </div>

      {phase === "loading" ? (
        <div className="game-loading" role="status">
          <span className="spinner" aria-hidden="true" />
          問題を準備しています…
        </div>
      ) : null}

      {phase === "correct" && lastGain !== null ? (
        <div className="correct-flash" role="status">
          <span className="correct-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M4 12l5 5L20 6" />
            </svg>
          </span>
          <span>正解</span>
          <strong>+{formatScore(lastGain)}</strong>
        </div>
      ) : null}

      {phase === "paused" ? (
        <div className="overlay pause-overlay">
          <div className="overlay-panel">
            <p className="eyebrow">PAUSED</p>
            <h2>一時停止中</h2>
            <p>残り時間は止まっています。再開すると続きから再開します。</p>
            <div className="button-row">
              <button
                type="button"
                className="button primary"
                onClick={resumeGame}
              >
                再開する
              </button>
              <button
                type="button"
                className="button ghost"
                onClick={quitToTitle}
              >
                タイトルへ
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {phase === "failure" && failure && copy ? (
        <div className={`overlay failure-overlay failure-${failure.pattern}`}>
          <div className="overlay-panel failure-panel">
            <OutcomeArt pattern={failure.pattern} />
            <p className="eyebrow">GAME OVER</p>
            <h2>{copy.title}</h2>
            <p className="failure-description">{copy.description}</p>
            <div className="failure-facts">
              {failure.url ? (
                <div className="failure-url">
                  <span className="failure-url-label">問題のURL</span>
                  <p className="failure-url-text">
                    {urlSegments.map((segment, index) =>
                      segment.highlighted ? (
                        <mark className="url-highlight" key={index}>
                          {segment.text}
                        </mark>
                      ) : (
                        <span key={index}>{segment.text}</span>
                      ),
                    )}
                  </p>
                </div>
              ) : null}
              <div className="failure-meta">
                {isSafeAnswer !== null && isSafeAnswer !== undefined ? (
                  <span
                    className={`fact ${isSafeAnswer ? "fact-safe" : "fact-unsafe"}`}
                  >
                    このURLは{isSafeAnswer ? "安全" : "危険"}でした
                  </span>
                ) : null}
                {hasUrlHighlight ? (
                  <span className="highlight-note">
                    ハイライト部分に注意
                  </span>
                ) : null}
              </div>
              {failure.reason ? (
                <p className="failure-reason">{failure.reason}</p>
              ) : (
                <p className="failure-reason muted">
                  正しいURLかどうかを確認しています…
                </p>
              )}
            </div>
            <div className="failure-actions">
              <button
                type="button"
                className="button primary"
                onClick={pendingResult ? goToResult : retryFinish}
                disabled={!pendingResult && !finishError}
              >
                {pendingResult
                  ? "結果を見る"
                  : finishError
                    ? "再試行する"
                    : "集計中…"}
              </button>
              <button
                type="button"
                className="button ghost"
                onClick={quitToTitle}
              >
                タイトルへ
              </button>
            </div>
            {finishError ? (
              <p className="inline-error">{finishError}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useState } from "react";
import { api, ApiClientError } from "../api/client";
import type {
  Difficulty,
  RankingEntry,
  RankingResponse,
} from "../api/types";
import { audio } from "../audio/AudioEngine";
import {
  DIFFICULTY_LABEL,
  formatAnswerMs,
  formatScore,
} from "../utils/format";

interface RankingScreenProps {
  playerId: string;
  initialDifficulty?: Difficulty;
  onDifficultyChange?: (difficulty: Difficulty) => void;
  onBack: () => void;
}

const TABS: Difficulty[] = [1, 2, 3];

function rankClass(rank: number): string {
  if (rank === 1) {
    return "rank-1";
  }
  if (rank === 2) {
    return "rank-2";
  }
  if (rank === 3) {
    return "rank-3";
  }
  return "";
}

function SelfBestCard({ entry }: { entry: RankingEntry }) {
  return (
    <div className="self-best">
      <div>
        <p className="eyebrow">YOUR BEST</p>
        <h3>あなたの自己ベスト</h3>
      </div>
      <div className="self-best-stats">
        <span>
          順位 <strong>{entry.rank}位</strong>
        </span>
        <span>
          スコア <strong>{formatScore(entry.score)}</strong>
        </span>
        <span>
          正解 <strong>{entry.correct_count}問</strong>
        </span>
        <span>
          平均 <strong>{formatAnswerMs(entry.average_answer_ms)}</strong>
        </span>
      </div>
    </div>
  );
}

export function RankingScreen({
  playerId,
  initialDifficulty = 1,
  onDifficultyChange,
  onBack,
}: RankingScreenProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [data, setData] = useState<RankingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setDifficulty(initialDifficulty);
  }, [initialDifficulty]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setData(null);
    api
      .getRanking(difficulty, playerId)
      .then((response) => {
        if (active) {
          setData(response);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return;
        }
        setError(
          requestError instanceof ApiClientError
            ? requestError.message
            : "ランキングを取得できませんでした",
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [difficulty, playerId, reloadToken]);

  return (
    <div className="content-screen ranking-screen">
      <div className="page-head">
        <div>
          <p className="eyebrow">RANKING</p>
          <h1>ランキング</h1>
          <p className="muted">
            プレイヤーごとの自己ベストを、スコア順に最大100件表示します。
          </p>
        </div>
        <button type="button" className="button ghost" onClick={onBack}>
          戻る
        </button>
      </div>

      <div className="tabs" role="tablist" aria-label="難易度別ランキング">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={difficulty === tab}
            className={difficulty === tab ? "tab active" : "tab"}
            onClick={() => {
              if (tab === difficulty) {
                return;
              }
              audio.click();
              setDifficulty(tab);
              onDifficultyChange?.(tab);
            }}
          >
            {DIFFICULTY_LABEL[tab]}
          </button>
        ))}
      </div>

      {data?.self_best ? <SelfBestCard entry={data.self_best} /> : null}

      <section className="panel ranking-panel" aria-live="polite">
        <div className="ranking-head">
          <h2>{DIFFICULTY_LABEL[difficulty]}ランキング</h2>
          <span className="muted">
            {data ? `${data.total_players}人のプレイヤー` : ""}
          </span>
        </div>

        {loading ? (
          <div className="ranking-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            読み込み中…
          </div>
        ) : error ? (
          <div className="empty-state">
            <p>{error}</p>
            <button
              type="button"
              className="button ghost"
              onClick={() => setReloadToken((value) => value + 1)}
            >
              再読み込み
            </button>
          </div>
        ) : data && data.entries.length > 0 ? (
          <div className="table-wrap">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>順位</th>
                  <th>プレイヤー</th>
                  <th>スコア</th>
                  <th>正解数</th>
                  <th>平均回答</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry) => (
                  <tr
                    key={`${entry.player_id}-${entry.rank}`}
                    className={entry.is_self ? "self-row" : undefined}
                  >
                    <td>
                      <span className={`rank ${rankClass(entry.rank)}`}>
                        {entry.rank}
                      </span>
                    </td>
                    <td>
                      <span className="ranking-name">
                        {entry.nickname || "名無し"}
                        {entry.is_self ? <small>あなた</small> : null}
                      </span>
                    </td>
                    <td className="score-cell">{formatScore(entry.score)}</td>
                    <td>{entry.correct_count}問</td>
                    <td>{formatAnswerMs(entry.average_answer_ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>まだ記録がありません。最初のプレイヤーになりましょう。</p>
            <button type="button" className="button primary" onClick={onBack}>
              遊んでみる
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

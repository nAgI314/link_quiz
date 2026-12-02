import type { FinishResponse } from "../api/types";
import {
  DIFFICULTY_LABEL,
  formatAnswerMs,
  formatPlayTime,
  formatScore,
} from "../utils/format";

interface ResultScreenProps {
  result: FinishResponse;
  onRetry: () => void;
  onRanking: () => void;
  onTitle: () => void;
}

function resultMessage(result: FinishResponse): string {
  if (result.game_clear) {
    return "問題ストックをすべて正解しました。お見事です。";
  }
  if (result.correct_count === 0) {
    return "まずはURLの綴りを、端から端までゆっくり見るところから。";
  }
  if (result.correct_count < 3) {
    return "偽装は1文字の違いから始まります。ドメインを区切って見てみましょう。";
  }
  if (result.correct_count < 6) {
    return "見抜く力がついてきました。次は「@」やサブドメインにも注目です。";
  }
  if (result.correct_count < 10) {
    return "かなりの精度です。制限時間が短くなっても同じ目線を保ちましょう。";
  }
  return "非常に鋭い判定です。ランキング上位を狙える実力です。";
}

export function ResultScreen({
  result,
  onRetry,
  onRanking,
  onTitle,
}: ResultScreenProps) {
  const title = result.game_clear ? "ゲームクリア" : "ゲームオーバー";

  return (
    <div className="content-screen result-screen">
      <section className={`result-hero ${result.game_clear ? "clear" : ""}`}>
        <p className="eyebrow">
          {result.game_clear ? "ALL CLEAR" : "RESULT"}
        </p>
        <h1>{title}</h1>
        <p className="result-message">{resultMessage(result)}</p>
        <div className="result-score">
          <span>スコア</span>
          <strong>{formatScore(result.score)}</strong>
        </div>
        <div className="result-badges">
          <span>{DIFFICULTY_LABEL[result.difficulty]}</span>
          {result.is_personal_best ? (
            <span className="best-badge">自己ベスト更新</span>
          ) : null}
          {result.rank !== null ? (
            <span className="rank-badge">今回 {result.rank}位</span>
          ) : null}
        </div>
      </section>

      <div className="result-stats">
        <div>
          <span>正解数</span>
          <strong>{result.correct_count}問</strong>
        </div>
        <div>
          <span>平均回答時間</span>
          <strong>{formatAnswerMs(result.average_answer_ms)}</strong>
        </div>
        <div>
          <span>最速回答時間</span>
          <strong>{formatAnswerMs(result.fastest_answer_ms)}</strong>
        </div>
        <div>
          <span>プレイ時間</span>
          <strong>{formatPlayTime(result.play_time_ms)}</strong>
        </div>
      </div>

      <section className="panel result-rank-panel">
        <div>
          <h2>ランキング</h2>
          {result.rank !== null ? (
            <p>
              自己ベストがトップ100入りしました。今回の順位は
              <strong>{result.rank}位</strong>です。
            </p>
          ) : result.is_personal_best ? (
            <p>
              自己ベストを更新しました。トップ100入りまであと少しです。
            </p>
          ) : (
            <p>自己ベストを更新すると、ここに順位が表示されます。</p>
          )}
        </div>
        <button type="button" className="button ghost" onClick={onRanking}>
          ランキングを見る
        </button>
      </section>

      <div className="result-actions">
        <button type="button" className="button primary" onClick={onRetry}>
          もう一度遊ぶ
        </button>
        <button type="button" className="button ghost" onClick={onTitle}>
          タイトルへ
        </button>
      </div>
    </div>
  );
}

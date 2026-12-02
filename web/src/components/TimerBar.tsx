import { formatSecondsFromMs } from "../utils/format";

interface TimerBarProps {
  remainingMs: number;
  limitMs: number;
}

export function TimerBar({ remainingMs, limitMs }: TimerBarProps) {
  const ratio = limitMs > 0 ? Math.max(0, Math.min(1, remainingMs / limitMs)) : 0;
  const level =
    remainingMs <= 3000 || ratio <= 0.2
      ? "critical"
      : ratio <= 0.45
        ? "warning"
        : "normal";

  return (
    <div className={`timer timer-${level}`} role="timer" aria-live="off">
      <div className="timer-head">
        <span className="timer-label">残り時間</span>
        <span className="timer-value">
          {formatSecondsFromMs(remainingMs)}
          <small>秒</small>
        </span>
      </div>
      <div
        className="timer-track"
        role="progressbar"
        aria-label="残り時間"
        aria-valuemin={0}
        aria-valuemax={limitMs}
        aria-valuenow={Math.round(remainingMs)}
      >
        <div
          className="timer-fill"
          style={{ width: `${(ratio * 100).toFixed(1)}%` }}
        />
      </div>
    </div>
  );
}

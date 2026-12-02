const BASE_SCORE = 100;
const POINTS_PER_DECISECOND = 1;
export const MIN_RESPONSE_MS = 100;

export function clampResponseMs(
  responseMs: number,
  timeLimitMs: number,
): number {
  return Math.min(Math.max(Math.trunc(responseMs), MIN_RESPONSE_MS), timeLimitMs);
}

export function remainingMsFor(
  timeLimitMs: number,
  responseMs: number,
): number {
  return Math.max(0, timeLimitMs - Math.max(0, responseMs));
}

export function scoreForAnswer(
  timeLimitMs: number,
  responseMs: number,
): number {
  const remainingMs = remainingMsFor(timeLimitMs, responseMs);
  return (
    BASE_SCORE +
    Math.floor(remainingMs / 100) * POINTS_PER_DECISECOND
  );
}

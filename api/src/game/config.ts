export type Difficulty = 1 | 2 | 3;

export interface DifficultyConfig {
  readonly label: string;
  readonly initialMs: number;
  readonly decrementMs: number;
  readonly minMs: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  1: {
    label: "初級",
    initialMs: 10_000,
    decrementMs: 200,
    minMs: 3_000,
  },
  2: {
    label: "中級",
    initialMs: 8_000,
    decrementMs: 250,
    minMs: 3_000,
  },
  3: {
    label: "上級",
    initialMs: 6_000,
    decrementMs: 300,
    minMs: 3_000,
  },
};

export const QUESTION_PREFETCH_LIMIT = 10;
export const QUESTION_REFILL_THRESHOLD = 5;

export function isDifficulty(value: number): value is Difficulty {
  return value === 1 || value === 2 || value === 3;
}

export function timeLimitFor(
  difficulty: Difficulty,
  correctCount: number,
): number {
  const config = DIFFICULTIES[difficulty];
  const safeCount = Math.max(0, Math.trunc(correctCount));
  return Math.max(
    config.minMs,
    config.initialMs - config.decrementMs * safeCount,
  );
}

export type OutcomeTrigger = "unsafe_opened" | "safe_flagged";

export interface OutcomePattern {
  id: string;
  trigger_type: OutcomeTrigger;
  result_type: "game_over" | "continue";
  presentation_key: string;
  weight: number;
}

export function chooseWeighted<T extends { weight: number }>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) {
    return null;
  }

  const positive = items.filter((item) => item.weight > 0);
  if (positive.length === 0) {
    return null;
  }

  const total = positive.reduce((sum, item) => sum + item.weight, 0);
  let threshold = random() * total;

  for (const item of positive) {
    threshold -= item.weight;
    if (threshold < 0) {
      return item;
    }
  }

  return positive[positive.length - 1] ?? null;
}

export function triggerFor(
  isSafe: boolean,
  action: "open" | "danger",
): OutcomeTrigger | null {
  if (!isSafe && action === "open") {
    return "unsafe_opened";
  }
  if (isSafe && action === "danger") {
    return "safe_flagged";
  }
  return null;
}

import { describe, expect, it } from "vitest";
import { timeLimitFor } from "./config";
import { chooseWeighted, triggerFor } from "./outcome";
import {
  clampResponseMs,
  remainingMsFor,
  scoreForAnswer,
} from "./scoring";

describe("timeLimitFor", () => {
  it("starts at the difficulty initial value", () => {
    expect(timeLimitFor(1, 0)).toBe(10_000);
    expect(timeLimitFor(2, 0)).toBe(8_000);
    expect(timeLimitFor(3, 0)).toBe(6_000);
  });

  it("decreases by the configured amount per correct answer", () => {
    expect(timeLimitFor(1, 1)).toBe(9_800);
    expect(timeLimitFor(2, 4)).toBe(7_000);
    expect(timeLimitFor(3, 5)).toBe(4_500);
  });

  it("never goes below the floor", () => {
    expect(timeLimitFor(1, 100)).toBe(3_000);
    expect(timeLimitFor(2, 100)).toBe(3_000);
    expect(timeLimitFor(3, 100)).toBe(3_000);
  });
});

describe("clampResponseMs", () => {
  it("clamps impossible and overtime response times", () => {
    expect(clampResponseMs(16, 10_000)).toBe(100);
    expect(clampResponseMs(5_700, 10_000)).toBe(5_700);
    expect(clampResponseMs(12_000, 10_000)).toBe(10_000);
  });
});

describe("scoreForAnswer", () => {
  it("matches the specification example", () => {
    const timeLimit = 10_000;
    const responseMs = 5_700;
    expect(remainingMsFor(timeLimit, responseMs)).toBe(4_300);
    expect(scoreForAnswer(timeLimit, responseMs)).toBe(143);
  });

  it("gives the base score with no time left", () => {
    expect(scoreForAnswer(10_000, 10_000)).toBe(100);
    expect(scoreForAnswer(10_000, 20_000)).toBe(100);
  });

  it("gives the maximum score when answered instantly", () => {
    expect(scoreForAnswer(10_000, 0)).toBe(200);
    expect(scoreForAnswer(3_000, 0)).toBe(130);
  });
});

describe("triggerFor", () => {
  it("returns the failure trigger for wrong answers", () => {
    expect(triggerFor(false, "open")).toBe("unsafe_opened");
    expect(triggerFor(true, "danger")).toBe("safe_flagged");
  });

  it("returns null for correct answers", () => {
    expect(triggerFor(true, "open")).toBeNull();
    expect(triggerFor(false, "danger")).toBeNull();
  });
});

describe("chooseWeighted", () => {
  const patterns = [
    { id: "a", weight: 1 },
    { id: "b", weight: 3 },
  ];

  it("picks a pattern based on the random value", () => {
    expect(chooseWeighted(patterns, () => 0)?.id).toBe("a");
    expect(chooseWeighted(patterns, () => 0.24)?.id).toBe("a");
    expect(chooseWeighted(patterns, () => 0.26)?.id).toBe("b");
    expect(chooseWeighted(patterns, () => 0.99)?.id).toBe("b");
  });

  it("ignores disabled or non-positive weights", () => {
    expect(chooseWeighted([{ id: "x", weight: 0 }], () => 0.5)).toBeNull();
    expect(chooseWeighted([], () => 0.5)).toBeNull();
  });
});

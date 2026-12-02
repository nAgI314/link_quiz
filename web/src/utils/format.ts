export function formatScore(score: number): string {
  return new Intl.NumberFormat("ja-JP").format(score);
}

export function formatSecondsFromMs(ms: number): string {
  const tenths = Math.max(0, Math.ceil(ms / 100));
  return (tenths / 10).toFixed(1);
}

export function formatAnswerMs(ms: number | null): string {
  if (ms === null) {
    return "—";
  }
  return `${(ms / 1000).toFixed(2)}秒`;
}

export function formatPlayTime(ms: number | null): string {
  if (ms === null) {
    return "—";
  }
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) {
    return `${seconds}秒`;
  }
  return `${minutes}分${seconds}秒`;
}

export function formatDateTime(value: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
  1: "初級",
  2: "中級",
  3: "上級",
};

export const DIFFICULTY_DESCRIPTION: Record<1 | 2 | 3, string> = {
  1: "10.0秒からスタート。まずはURLの形に慣れよう。",
  2: "8.0秒からスタート。タイポとサブドメインに注意。",
  3: "6.0秒からスタート。細かい偽装を見抜く上級者向け。",
};

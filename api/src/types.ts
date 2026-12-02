export interface QuestionForClient {
  id: number;
  url: string;
  difficulty: number;
  category: string;
  source_domain: string;
  generation_pattern: string;
}

export interface QuestionRecord extends QuestionForClient {
  is_safe: boolean;
  reason: string;
}

export interface RunRecord {
  id: string;
  player_id: string;
  difficulty: 1 | 2 | 3;
  score: number;
  correct_count: number;
  total_answer_ms: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  started_at: Date;
  finished_at: Date | null;
  status: "playing" | "finished" | "aborted";
}

export interface AnswerAggregate {
  answered_count: number;
  score: number;
  correct_count: number;
  total_answer_ms: number;
  fastest_answer_ms: number | null;
}

export function isoDate(value: Date | string | null): string | null {
  if (value === null) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(value).toISOString();
}

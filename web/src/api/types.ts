export type Difficulty = 1 | 2 | 3;
export type AnswerAction = "open" | "danger";

export interface Question {
  id: number;
  url: string;
  difficulty: number;
  category: string;
  source_domain: string;
  generation_pattern: string;
}

export interface CreateRunResponse {
  run_id: string;
  player_id: string;
  nickname: string;
  difficulty: Difficulty;
  initial_time_limit_ms: number;
  time_limit_config: {
    initial_ms: number;
    decrement_ms: number;
    min_ms: number;
  };
}

export interface QuestionsResponse {
  run_id: string;
  questions: Question[];
}

export interface OutcomePatternResponse {
  id: string;
  presentation_key: string;
  result_type: "game_over" | "continue";
}

export interface AnswerResponse {
  correct: boolean;
  is_safe: boolean;
  reason: string;
  score_delta: number;
  score: number;
  correct_count: number;
  next_time_limit_ms: number;
  outcome_pattern: OutcomePatternResponse | null;
  game_over: boolean;
}

export type FinishReason = "game_over" | "cleared" | "aborted" | "timeout";

export interface TimeoutQuestion {
  id: number;
  url: string;
  is_safe: boolean;
  reason: string;
}

export interface FinishResponse {
  run_id: string;
  reason: FinishReason;
  difficulty: Difficulty;
  status: "finished" | "aborted" | "playing";
  score: number;
  correct_count: number;
  answered_count: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  total_answer_ms: number;
  play_time_ms: number | null;
  rank: number | null;
  is_personal_best: boolean;
  game_clear: boolean;
  timeout_question: TimeoutQuestion | null;
  finished_at: string | null;
}

export interface RankingEntry {
  rank: number;
  player_id: string;
  nickname: string;
  score: number;
  correct_count: number;
  average_answer_ms: number | null;
  fastest_answer_ms: number | null;
  achieved_at: string | null;
  is_self: boolean;
}

export interface RankingResponse {
  difficulty: Difficulty;
  total_players: number;
  entries: RankingEntry[];
  self_best: RankingEntry | null;
}

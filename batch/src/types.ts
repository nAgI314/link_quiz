export interface QuestionSeed {
  url: string;
  is_safe: boolean;
  difficulty: number;
  category: string;
  reason: string;
  source_domain: string;
  generation_pattern: string;
}

export interface CorrectCandidate extends QuestionSeed {
  brand: string;
}

export interface FakeCandidate extends QuestionSeed {
  needsDns: boolean;
}

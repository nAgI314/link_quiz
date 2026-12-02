CREATE TABLE IF NOT EXISTS players (
  id CHAR(36) PRIMARY KEY,
  nickname VARCHAR(24) NOT NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS questions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  url VARCHAR(2048) NOT NULL,
  url_hash BINARY(32) GENERATED ALWAYS AS (UNHEX(SHA2(url, 256))) STORED,
  is_safe BOOLEAN NOT NULL,
  difficulty TINYINT NOT NULL,
  category VARCHAR(32) NOT NULL,
  reason TEXT NOT NULL,
  source_domain VARCHAR(255) NOT NULL,
  generation_pattern VARCHAR(64) NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_url_difficulty (url_hash, difficulty),
  KEY idx_random (difficulty, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS runs (
  id CHAR(36) PRIMARY KEY,
  player_id CHAR(36) NOT NULL,
  difficulty TINYINT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  total_answer_ms BIGINT NOT NULL DEFAULT 0,
  average_answer_ms INT NULL,
  fastest_answer_ms INT NULL,
  started_at DATETIME NOT NULL,
  finished_at DATETIME NULL,
  status ENUM('playing','finished','aborted') NOT NULL DEFAULT 'playing',
  KEY idx_runs_player (player_id),
  KEY idx_runs_ranking (difficulty, status, score, correct_count, average_answer_ms),
  CONSTRAINT fk_runs_player FOREIGN KEY (player_id) REFERENCES players (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS run_questions (
  run_id CHAR(36) NOT NULL,
  question_id BIGINT NOT NULL,
  served_at DATETIME NOT NULL,
  PRIMARY KEY (run_id, question_id),
  KEY idx_run_questions_question (question_id),
  CONSTRAINT fk_run_questions_run FOREIGN KEY (run_id) REFERENCES runs (id) ON DELETE CASCADE,
  CONSTRAINT fk_run_questions_question FOREIGN KEY (question_id) REFERENCES questions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS answers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  run_id CHAR(36) NOT NULL,
  question_id BIGINT NOT NULL,
  action ENUM('open','danger') NOT NULL,
  is_correct BOOLEAN NOT NULL,
  response_ms INT NOT NULL,
  outcome_pattern VARCHAR(32) NULL,
  score_delta INT NOT NULL DEFAULT 0,
  answered_at DATETIME NOT NULL,
  KEY idx_answers_run (run_id),
  KEY idx_answers_question (question_id),
  UNIQUE KEY uq_answer_run_question (run_id, question_id),
  CONSTRAINT fk_answers_run FOREIGN KEY (run_id) REFERENCES runs (id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS outcome_patterns (
  id VARCHAR(32) PRIMARY KEY,
  trigger_type ENUM('unsafe_opened','safe_flagged') NOT NULL,
  result_type ENUM('game_over','continue') NOT NULL,
  presentation_key VARCHAR(64) NOT NULL,
  weight INT NOT NULL DEFAULT 1,
  enabled BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

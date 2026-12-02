import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { QuestionSeed } from "./types";

export interface DifficultyCounts {
  correct: number;
  fake: number;
  total: number;
}

export interface ExistingState {
  counts: Map<number, DifficultyCounts>;
  keys: Set<string>;
}

export function questionKey(difficulty: number, url: string): string {
  return `${difficulty}\u0000${url}`;
}

export async function loadExistingState(pool: Pool): Promise<ExistingState> {
  const [rows] = await pool.query<
    (RowDataPacket & {
      difficulty: number;
      is_safe: number;
      url: string;
    })[]
  >(
    `SELECT difficulty, is_safe, url
     FROM questions
     WHERE status = 'active'`,
  );

  const counts = new Map<number, DifficultyCounts>();
  const keys = new Set<string>();

  for (const row of rows) {
    const entry = counts.get(row.difficulty) ?? {
      correct: 0,
      fake: 0,
      total: 0,
    };
    if (row.is_safe) {
      entry.correct += 1;
    } else {
      entry.fake += 1;
    }
    entry.total += 1;
    counts.set(row.difficulty, entry);
    keys.add(questionKey(row.difficulty, row.url));
  }

  return { counts, keys };
}

export async function insertQuestions(
  pool: Pool,
  seeds: QuestionSeed[],
): Promise<number> {
  if (seeds.length === 0) {
    return 0;
  }

  const createdAt = new Date();
  let inserted = 0;

  for (let offset = 0; offset < seeds.length; offset += 200) {
    const chunk = seeds.slice(offset, offset + 200);
    const placeholders = chunk
      .map(() => "(?, ?, ?, ?, ?, ?, ?, 'active', ?)")
      .join(", ");
    const values = chunk.flatMap((seed) => [
      seed.url,
      seed.is_safe,
      seed.difficulty,
      seed.category,
      seed.reason,
      seed.source_domain,
      seed.generation_pattern,
      createdAt,
    ]);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT IGNORE INTO questions
         (url, is_safe, difficulty, category, reason, source_domain,
          generation_pattern, status, created_at)
       VALUES ${placeholders}`,
      values,
    );
    inserted += result.affectedRows;
  }

  return inserted;
}

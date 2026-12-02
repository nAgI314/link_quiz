import { z } from "zod";

const nickname = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => [...value].length >= 1, {
    message: "ニックネームを入力してください",
  })
  .refine((value) => [...value].length <= 12, {
    message: "ニックネームは12文字以内で入力してください",
  })
  .refine(
    (value) =>
      [...value].every((character) => {
        const code = character.codePointAt(0) ?? 0;
        return code >= 0x20 && code !== 0x7f;
      }),
    {
      message: "使用できない文字が含まれています",
    },
  );

const difficulty = z
  .number()
  .int()
  .refine((value) => value === 1 || value === 2 || value === 3, {
    message: "難易度は1〜3で指定してください",
  });

const difficultyQuery = z.coerce
  .number()
  .int()
  .refine((value) => value === 1 || value === 2 || value === 3, {
    message: "難易度は1〜3で指定してください",
  });

export const createRunSchema = z.object({
  nickname,
  difficulty,
  player_id: z.string().uuid().optional(),
});

export const questionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const answerSchema = z.object({
  question_id: z.number().int().positive(),
  action: z.enum(["open", "danger"]),
  response_ms: z.number().int().min(0).max(120_000),
});

export const finishSchema = z.object({
  reason: z.enum(["game_over", "cleared", "aborted", "timeout"]),
  question_id: z.number().int().positive().optional(),
});

export const runIdParamSchema = z.object({
  runId: z.string().uuid(),
});

export const rankingQuerySchema = z.object({
  difficulty: difficultyQuery,
  limit: z.coerce.number().int().min(1).max(100).default(100),
  player_id: z.string().uuid().optional(),
});

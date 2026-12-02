import { Router } from "express";
import type { Pool } from "mysql2/promise";
import type { Difficulty } from "../game/config";
import { getRanking } from "../services/rankings";
import { rankingQuerySchema } from "../validation";

export function rankingsRouter(pool: Pool): Router {
  const router = Router();

  router.get("/", async (req, res) => {
    const query = rankingQuerySchema.parse(req.query);
    const result = await getRanking(
      pool,
      query.difficulty as Difficulty,
      query.limit,
      query.player_id,
    );

    res.json({
      difficulty: query.difficulty,
      total_players: result.totalPlayers,
      entries: result.entries,
      self_best: result.selfBest,
    });
  });

  return router;
}

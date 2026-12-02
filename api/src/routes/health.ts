import { Router } from "express";
import type { Pool } from "mysql2/promise";

export function healthRouter(pool: Pool): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({
        status: "ok",
        db: "ok",
        uptime_seconds: Math.round(process.uptime()),
      });
    } catch {
      res.status(503).json({
        status: "error",
        db: "error",
        uptime_seconds: Math.round(process.uptime()),
      });
    }
  });

  return router;
}

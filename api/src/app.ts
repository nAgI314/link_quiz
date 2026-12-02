import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";
import helmet from "helmet";
import type { Pool } from "mysql2/promise";
import { ZodError } from "zod";
import { env } from "./env";
import { ApiError } from "./errors";
import { healthRouter } from "./routes/health";
import { rankingsRouter } from "./routes/rankings";
import { runsRouter } from "./routes/runs";

export function createApp(pool: Pool): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.trustProxy ? 1 : false);
  app.use(helmet());
  app.use(express.json({ limit: "16kb" }));

  app.use("/api/health", healthRouter(pool));
  app.use("/api/runs", runsRouter(pool));
  app.use("/api/rankings", rankingsRouter(pool));

  const notFoundHandler: RequestHandler = (_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "エンドポイントが見つかりません",
      },
    });
  };
  app.use(notFoundHandler);

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        error: {
          code: "INVALID_REQUEST",
          message: error.issues[0]?.message ?? "入力内容を確認してください",
          details: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      });
      return;
    }

    if (error instanceof ApiError) {
      res.status(error.statusCode).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    if (
      error instanceof SyntaxError &&
      "status" in error &&
      (error as { status?: number }).status === 400
    ) {
      res.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "リクエストの形式が正しくありません",
        },
      });
      return;
    }

    console.error("[api] unhandled error", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "サーバーエラーが発生しました",
      },
    });
  };
  app.use(errorHandler);

  return app;
}

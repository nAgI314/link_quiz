import { createApp } from "./app";
import { createPool } from "./db";
import { env } from "./env";
import { resolveMigrationsDir, runMigrations } from "./migrate";

async function main(): Promise<void> {
  const pool = createPool();

  if (env.autoMigrate) {
    await runMigrations(pool, resolveMigrationsDir());
  }

  const app = createApp(pool);
  const server = app.listen(env.port, () => {
    console.log(`[api] listening on :${env.port}`);
  });

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`[api] received ${signal}, shutting down`);
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();

    server.close(() => {
      pool
        .end()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((error) => {
  console.error("[api] failed to start", error);
  process.exit(1);
});

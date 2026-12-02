import { createPool } from "./db";
import { resolveMigrationsDir, runMigrations } from "./migrate";

async function main(): Promise<void> {
  const pool = createPool();
  try {
    await runMigrations(pool, resolveMigrationsDir());
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

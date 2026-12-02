import fs from "node:fs";
import path from "node:path";
import type { Pool, RowDataPacket } from "mysql2/promise";

export function resolveMigrationsDir(): string {
  const configured = process.env.MIGRATIONS_DIR;
  if (configured) {
    return path.resolve(configured);
  }
  return path.resolve(__dirname, "../migrations");
}

export async function runMigrations(pool: Pool, dir: string): Promise<void> {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at DATETIME NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,
  );

  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  const [appliedRows] = await pool.query<(RowDataPacket & { name: string })[]>(
    "SELECT name FROM schema_migrations",
  );
  const applied = new Set(appliedRows.map((row) => row.name));

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(sql);
      await connection.query(
        "INSERT INTO schema_migrations (name, applied_at) VALUES (?, UTC_TIMESTAMP())",
        [file],
      );
      await connection.commit();
      console.log(`[migrate] applied ${file}`);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

for (const candidate of [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "../.env"),
]) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
  }
}

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  db: {
    host: process.env.DB_HOST ?? process.env.MYSQL_HOST ?? "127.0.0.1",
    port: readInt("DB_PORT", readInt("MYSQL_PORT", 3306)),
    user: process.env.DB_USER ?? process.env.MYSQL_USER ?? "root",
    password:
      process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? "password",
    database:
      process.env.DB_NAME ?? process.env.MYSQL_DATABASE ?? "link_quiz",
  },
  safeBrowsingApiKey: process.env.SAFE_BROWSING_API_KEY ?? "",
};

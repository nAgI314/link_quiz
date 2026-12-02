import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const candidates = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "../.env"),
];

for (const candidate of candidates) {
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

function readBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined) {
    return fallback;
  }
  return raw === "1" || raw.toLowerCase() === "true";
}

function readTrustProxy(): boolean | number {
  const raw = process.env.TRUST_PROXY;
  if (raw === undefined) {
    return 2;
  }
  if (raw === "false" || raw === "0") {
    return false;
  }
  if (raw === "true") {
    return 1;
  }
  const hops = Number.parseInt(raw, 10);
  return Number.isFinite(hops) ? hops : 2;
}

export const env = {
  port: readInt("PORT", 3001),
  trustProxy: readTrustProxy(),
  autoMigrate: readBool("AUTO_MIGRATE", true),
  rateLimit: {
    windowMs: readInt("RATE_LIMIT_WINDOW_MS", 60_000),
    max: readInt("RATE_LIMIT_MAX", 120),
  },
  db: {
    host: process.env.DB_HOST ?? process.env.MYSQL_HOST ?? "127.0.0.1",
    port: readInt("DB_PORT", readInt("MYSQL_PORT", 3306)),
    user: process.env.DB_USER ?? process.env.MYSQL_USER ?? "root",
    password:
      process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? "password",
    database:
      process.env.DB_NAME ?? process.env.MYSQL_DATABASE ?? "link_quiz",
    connectionLimit: readInt("DB_POOL_SIZE", 10),
  },
};

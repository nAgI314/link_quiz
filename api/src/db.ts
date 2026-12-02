import mysql, { type Pool } from "mysql2/promise";
import { env } from "./env";

export function createPool(): Pool {
  return mysql.createPool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    waitForConnections: true,
    connectionLimit: env.db.connectionLimit,
    queueLimit: 0,
    timezone: "Z",
    decimalNumbers: true,
    multipleStatements: true,
    enableKeepAlive: true,
    allowPublicKeyRetrieval: true,
  });
}

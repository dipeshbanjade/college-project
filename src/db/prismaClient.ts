import path from "path";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// Load env vars here too, not just in the entry file — ES imports are
// hoisted above regular statements, so an entry file's own dotenv.config()
// call can run AFTER this module (and the adapter below) has already read
// process.env, silently falling back to defaults (wrong DB port, etc.).
dotenv.config({ path: path.resolve(process.cwd(), "src", ".env") });

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "elearning",
  connectionLimit: Number(process.env.DB_POOL_LIMIT) || 10,
  // Hostinger's remote MySQL can be slow/flaky over the public internet;
  // the driver's 10s default acquire timeout is too tight for that link.
  acquireTimeout: 30000,
  connectTimeout: 20000,
});

const prisma = new PrismaClient({ adapter });

export const connectDb = async (): Promise<void> => {
  await prisma.$connect();
  console.log("Database is connected.");
};

// Without this, killing/restarting the process (ts-node-dev --respawn,
// deploys, crashes) leaves the pool's TCP sockets open on the MariaDB
// side until they time out — those linger against Hostinger's
// account-wide connection cap and can starve the next pool.
const shutdown = async (signal: string): Promise<void> => {
  console.log(`${signal} received, closing database pool...`);
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

export default prisma;

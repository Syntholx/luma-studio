import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client.ts";

function openDatabase(name: string, configuredPath?: string) {
  const path = resolve(
    configuredPath ||
      fileURLToPath(
        new URL("./data/" + name, import.meta.url),
      ),
  );
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;",
  );
  return { path, db };
}

export function transaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = run();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const accounts = openDatabase(
  "accounts.db",
  process.env.Accounts__DatabasePath,
);
export const accountDb = accounts.db;
export const orderDb = openDatabase(
  "orders.db",
  process.env.Orders__DatabasePath,
).db;
accountDb.exec(`
  CREATE TABLE IF NOT EXISTS DemoAccounts (Id TEXT NOT NULL PRIMARY KEY, Email TEXT NOT NULL UNIQUE, PasswordHash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS DemoSessions (TokenHash TEXT NOT NULL PRIMARY KEY, AccountId TEXT NOT NULL REFERENCES DemoAccounts(Id) ON DELETE CASCADE, ExpiresAt INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS IX_DemoSessions_AccountId ON DemoSessions(AccountId);
  CREATE TABLE IF NOT EXISTS DemoAddresses (AccountId TEXT NOT NULL PRIMARY KEY REFERENCES DemoAccounts(Id) ON DELETE CASCADE, StreetAddress TEXT NOT NULL, PostalCode TEXT NOT NULL, City TEXT NOT NULL);
`);
transaction(orderDb, () => {
  orderDb.exec(`
    CREATE TABLE IF NOT EXISTS DemoOrders (IdempotencyKey TEXT PRIMARY KEY, RequestHash TEXT NOT NULL, ResponseJson TEXT NOT NULL, ExpiresAt INTEGER NOT NULL, AccountId TEXT);
    CREATE INDEX IF NOT EXISTS IX_DemoOrders_ExpiresAt ON DemoOrders(ExpiresAt);
  `);
  if (
    !orderDb
      .prepare("PRAGMA table_info(DemoOrders)")
      .all()
      .some((column) => column.name === "AccountId")
  ) {
    orderDb.exec("ALTER TABLE DemoOrders ADD COLUMN AccountId TEXT");
  }
});
export const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: "file:" + accounts.path }),
});

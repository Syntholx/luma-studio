import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { migrateOrders } from "./migrateOrders.ts";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client.ts";

function openDatabase(name: string, configuredPath?: string) {
  const path = resolve(
    /* turbopackIgnore: true */
    configuredPath || resolve(process.cwd(), "data", name),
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
transaction(accountDb, () => {
  renameTableIfNeeded(accountDb, "DemoAccounts", "Accounts");
  renameTableIfNeeded(accountDb, "DemoSessions", "Sessions");
  renameTableIfNeeded(accountDb, "DemoAddresses", "Addresses");

  accountDb.exec(`
  CREATE TABLE IF NOT EXISTS Accounts (Id TEXT NOT NULL PRIMARY KEY, Email TEXT NOT NULL UNIQUE, PasswordHash TEXT NOT NULL, IsAdmin INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS Sessions (TokenHash TEXT NOT NULL PRIMARY KEY, AccountId TEXT NOT NULL REFERENCES Accounts(Id) ON DELETE CASCADE, ExpiresAt INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS IX_Sessions_AccountId ON Sessions(AccountId);
  CREATE TABLE IF NOT EXISTS Addresses (AccountId TEXT NOT NULL PRIMARY KEY REFERENCES Accounts(Id) ON DELETE CASCADE, StreetAddress TEXT NOT NULL, PostalCode TEXT NOT NULL, City TEXT NOT NULL);
DROP INDEX IF EXISTS IX_DemoSessions_AccountId;
`);

  if (
    !accountDb
      .prepare("PRAGMA table_info(Accounts)")
      .all()
      .some((column) => column.name === "IsAdmin")
  ) {
    accountDb.exec(
      "ALTER TABLE Accounts ADD COLUMN IsAdmin INTEGER NOT NULL DEFAULT 0",
    );
  }
});

transaction(orderDb, () => {
  renameTableIfNeeded(orderDb, "DemoOrders", "Orders");
  orderDb.exec(`
CREATE TABLE IF NOT EXISTS OrderCounters
(
    Year       INTEGER PRIMARY KEY,
    LastNumber INTEGER NOT NULL DEFAULT 0
);

    CREATE TABLE IF NOT EXISTS Orders (IdempotencyKey TEXT PRIMARY KEY, RequestHash TEXT NOT NULL, ResponseJson TEXT NOT NULL, ExpiresAt INTEGER NOT NULL, AccountId TEXT);
DROP INDEX IF EXISTS IX_DemoOrders_ExpiresAt;
`);
  if (
    !orderDb
      .prepare("PRAGMA table_info(Orders)")
      .all()
      .some((column) => column.name === "AccountId")
  ) {
    orderDb.exec("ALTER TABLE Orders ADD COLUMN AccountId TEXT");
  }
  migrateOrders(orderDb);
  orderDb.exec(`
    CREATE TABLE IF NOT EXISTS OrderStatusEvents (
      EventId INTEGER PRIMARY KEY,
      OrderId TEXT NOT NULL REFERENCES Orders(OrderId) ON DELETE CASCADE,
      Status TEXT NOT NULL CHECK (Status IN ('Processing', 'Shipped', 'Delivered')),
      ChangedAt TEXT NOT NULL,
      ActorId TEXT NOT NULL,
      UNIQUE (OrderId, Status)
    );
    CREATE INDEX IF NOT EXISTS IX_OrderStatusEvents_OrderId ON OrderStatusEvents(OrderId, EventId);
    CREATE INDEX IF NOT EXISTS IX_Orders_ExpiresAt ON Orders(ExpiresAt);
    CREATE UNIQUE INDEX IF NOT EXISTS IX_Orders_OrderNumber
      ON Orders (json_extract(ResponseJson, '$.orderNumber'));
  `);
});
function renameTableIfNeeded(
  db: DatabaseSync,
  oldName: string,
  newName: string,
) {
  const oldTable = db
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = ?")
    .get(oldName);
  const newTable = db
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name=?")
    .get(newName);
  if (oldTable && !newTable) {
    db.exec(`ALTER TABLE "${oldName}" RENAME TO "${newName}"`);
  }
}
export const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: "file:" + accounts.path }),
});

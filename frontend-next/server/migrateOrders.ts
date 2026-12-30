import type { DatabaseSync } from "node:sqlite";
import { ORDER_RETENTION_MS } from "./orderRetention.ts";

// Called inside the startup transaction, before expiry cleanup.
export function migrateOrders(orderDb: DatabaseSync) {
  if (
    orderDb
      .prepare("PRAGMA table_info(Orders)")
      .all()
      .some((column) => column.name === "OrderId")
  )
    return;

  orderDb.exec(`
    CREATE TABLE OrdersNew (
      OrderId TEXT PRIMARY KEY NOT NULL,
      AccountId TEXT,
      ResponseJson TEXT NOT NULL,
      ExpiresAt INTEGER NOT NULL
    );
    CREATE TABLE IdempotencyKeys (
      IdempotencyKey TEXT PRIMARY KEY NOT NULL,
      RequestHash TEXT NOT NULL,
      OrderId TEXT NOT NULL REFERENCES OrdersNew(OrderId) ON DELETE CASCADE,
      ExpiresAt INTEGER NOT NULL
    );
  `);

  orderDb
    .prepare(
      `
    WITH legacy AS (
      SELECT AccountId, ResponseJson,
        CAST(ROUND(unixepoch(json_extract(ResponseJson, '$.createdAt'), 'subsec') * 1000) AS INTEGER)
          + ? AS deadline
      FROM Orders
    )
    INSERT INTO OrdersNew (OrderId, AccountId, ResponseJson, ExpiresAt)
    SELECT json_extract(ResponseJson, '$.orderId'), AccountId,
      json_set(ResponseJson, '$.expiresAt', strftime('%Y-%m-%dT%H:%M:%fZ', deadline / 1000.0, 'unixepoch')),
      deadline
    FROM legacy
  `,
    )
    .run(ORDER_RETENTION_MS);

  // The old expiry already represents the original retry deadline.
  orderDb.exec(`
    INSERT INTO IdempotencyKeys (IdempotencyKey, RequestHash, OrderId, ExpiresAt)
    SELECT IdempotencyKey, RequestHash, json_extract(ResponseJson, '$.orderId'), ExpiresAt
    FROM Orders;

    DROP TABLE Orders;
    ALTER TABLE OrdersNew RENAME TO Orders;
    CREATE INDEX IX_IdempotencyKeys_ExpiresAt ON IdempotencyKeys(ExpiresAt);
    CREATE INDEX IX_IdempotencyKeys_OrderId ON IdempotencyKeys(OrderId);
  `);
}

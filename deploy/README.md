# Luma deployment

The public gateway sends HTTPS traffic to the Luma Caddy service on port 8080. Caddy forwards requests to the private Next.js service. Only Caddy sets the trusted client IP header. The app serves the storefront, session endpoints and checkout.

Build both images from the same commit using `docker compose -f deploy/compose.yaml build`. The app image runs the production build and HTTP tests with temporary databases. Keep the existing Compose project name, account feature flag, SQLite paths and named order-data volume. Back up the databases before switching, record the previous image IDs and retain both images for rollback.

## Order migration for v1.3.0

This upgrade starts from v1.2.0. The first database initialization migrates the orders in a transaction. Rehearse on isolated copies before switching the public demo.

1. Record both SQLite paths, volume, permissions, Compose configuration and image IDs. Pause writes, stop the old API and use SQLite backup to copy both databases to a private location outside the volume. Keep the originals for [rollback](#rollback). Check that `PRAGMA integrity_check` returns `ok` and `PRAGMA foreign_key_check` returns no rows.
2. On working copies, record the order IDs from `ResponseJson`, owners (including guests), order numbers, creation times, original key deadlines and annual counters. Start the new API against the copies and request order history. If migration fails, inspect the error before retrying.
3. Check `Orders.OrderId`, owners and counters against the snapshot. Order expiry in both the row and confirmation follows the [retention policy](../docs/ORDERS_API.md#scope-and-retention) from creation, not migration time. Keys keep their original deadlines in `IdempotencyKeys`. Allow for cleanup of expired rows. Already deleted orders cannot be recovered by migration.
4. Repeat both SQLite checks. Verify the expiry indexes on both tables, the unique order number index and the key table's order ID index. Restart and check history and order details. On the copies, verify that a retry within the window returns the same order and that removing the key leaves the order intact.
5. With traffic paused, repeat the upgrade on the current backed-up volume using both images from the same commit. Check sign-in, customer history, admin access and guest checkout with fictional details before reopening traffic. The old API expects retry columns in `Orders`, so an image-only rollback is unsafe.

## SQLite migration for v1.1.0

The public store must stay in demo mode. The supplied Compose file omits `DEMO_MODE`, so the API defaults to simulated checkout. An explicit `DEMO_MODE=false` in the API container disables checkout. Setting a variable in the host shell alone does not pass it into the container.

1. Before starting the new image, record the effective database paths and volume. The defaults inside the API container are `/var/lib/luma-orders/accounts.db` and `/var/lib/luma-orders/orders.db`. Check for an account path override. Keep the existing volume and preserve access for UID/GID 1654.
2. Pause public writes and stop the old API. Use SQLite's backup facility to save both databases to a new, private location outside the application volume. Keep the pair together with the previous release information. Never commit these files. Verify each backup with `PRAGMA integrity_check;` (expected `ok`) and `PRAGMA foreign_key_check;` (expected no rows).
3. Rehearse on separate working copies. Record counts for `DemoAccounts`, `DemoSessions`, `DemoAddresses` and `DemoOrders`, including the number of unexpired orders. Start the new API against the copies, then exercise account and order routes to initialise the database module. It renames the tables to `Accounts`, `Sessions`, `Addresses` and `Orders` and creates `OrderCounters`. If both old and new names exist for a table, stop and reconcile them before proceeding. The migration does not merge them.
4. Compare counts and check foreign keys and integrity again. Allow for expired orders removed by cleanup. Verify `IX_Sessions_AccountId`, `IX_Orders_ExpiresAt` and the unique `IX_Orders_OrderNumber` with `PRAGMA index_list` on their respective tables. Restart and confirm that records and counters survive. Restore the backups to a separate test location and verify the original schema and counts.
5. Recreate both Luma services from the same commit against the persistent volume. Repeat the migration checks before reopening writes. Check the homepage notice, assets, sign-in, address, order history, admin tables and a simulated checkout with fictional details. Replaying a request should retain the original number.

## Rollback

Keep traffic paused and stop the API. Preserve the migrated databases separately, including any SQLite journal or WAL files. If writes have resumed, reconcile newer records and counters before restoring an earlier snapshot. An older backup alone would lose those writes and could lead to number reuse.

Restore both pre-migration databases together into clean paths with the original permissions. Keep stale journal, WAL and SHM files away from the restored files. Restore the previous Compose configuration and both image versions before restarting. Verify the old table names, integrity, counts, sign-in and checkout before reopening traffic. Reverting only the images can leave the old application looking for tables that have been renamed.

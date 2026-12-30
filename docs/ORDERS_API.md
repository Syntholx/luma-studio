# Orders API — v1

The Next.js checkout endpoint accepts simulated orders only.

## Scope and retention

Demo orders do not trigger payments, stock reservations, email, invoicing or real shipping. Do not enter real personal data. Order emails must use a fictional domain ending in `.test`, `.invalid` or `.example`, such as `user@example.test`.

On `main` (target v1.3.0), SQLite stores the confirmation, stable order ID, expiry and optional account ID in `Orders`. Each row in `IdempotencyKeys` links a retry key and request fingerprint to an order by `OrderId` and has its own expiry. Deleting an order also removes its keys through `ON DELETE CASCADE`. The order record does not store or return the submitted name or email as separate fields; both contribute to the request fingerprint.

Orders expire 30 days after creation. Idempotency keys expire after 24 hours. Expiring an idempotency key does not delete the associated order. The same retention periods apply to both guest orders and orders placed by registered users.

Expired records are removed at startup, before a write and every minute while the API is running. SQLite secure deletion is enabled, but this does not remove external backups. The API does not create automatic backups. See the [migration guide](../deploy/README.md#order-migration-for-v130) for manual backups. There is no public order lookup or listing endpoint.

## Account history

`GET /api/account/orders` uses the session cookie. A valid session receives a JSON array
of its unexpired orders, newest first. An account with no matching orders receives an empty array.
Each entry contains `status`, `orderId`, `orderNumber`, `createdAt`, `currency`, `grandTotal` and the original `items` array
with the same fields as the confirmation below. Missing or invalid sessions receive 401.
The response uses `Cache-Control: no-store`. With accounts disabled the route returns 404.

## Order details

Only administrators receive `nextStatus` and the additional boolean field `isGuest`. It is true when the order has no associated account. The response omits the account ID for all callers.

`GET /api/orders/{orderId}` uses the internal ID from order history. Display `orderNumber` to the customer. A successful request returns the saved checkout confirmation plus `status` and `statusHistory` as JSON with status 200 and `Cache-Control: no-store`.

Customers can read their own active orders. Administrators can read any active order, including guest orders. An absent or invalid session returns 401. Missing, expired and inaccessible orders all return 404 with an empty body. Disabling accounts also disables this route (404).

## Fulfilment status

The initial state is `Pending` at the order's original `createdAt`, including for existing orders. The only allowed progression is Pending → Processing → Shipped → Delivered. The final state has `nextStatus: null`. Changes simulate fulfilment and never trigger a shipment.

Administrators can send `PATCH /api/admin/orders/{orderId}/status` with their session cookie and `Content-Type: application/json`. Use the internal order ID. Send the status last seen and the next status returned by the server.

```json
{ "expectedStatus": "Pending", "status": "Processing" }
```

A successful update returns HTTP 200 and the complete updated timeline in acceptance order.

```json
{
  "status": "Processing",
  "nextStatus": "Shipped",
  "statusHistory": [
    { "status": "Pending", "changedAt": "2026-12-30T10:00:00.000Z" },
    { "status": "Processing", "changedAt": "2026-12-30T10:03:00.000Z" }
  ]
}
```

| HTTP | Code | Client action |
| --- | --- | --- |
| 400 | `invalid_status` | Check both fields and their exact spelling. |
| 401 | `not_authenticated` | Sign in again. |
| 403 | `forbidden` | Administrator access is required. |
| 404 | `order_not_found` | The order is missing or expired. Disabled accounts also return 404 without a body. |
| 409 | `stale_status` | Reload details before offering another action. |
| 409 | `invalid_transition` | Only the immediate next stage is valid. |

The server checks the current state and inserts the event in one SQLite write transaction. Each accepted change stores the server time and authenticated administrator ID in `OrderStatusEvents`. Actor IDs stay private. Deleting the order removes its events. Checkout retries still return the original purchase confirmation. Read order details for live status.

## Request

`POST /api/orders` with `Content-Type: application/json`. The request reader limits the body to 16 KiB. Send a random hyphenated UUID in the `Idempotency-Key` header, for example one generated with `crypto.randomUUID()`.

```json
{
  "customerName": "Alex",
  "email": "user@example.test",
  "deliveryMethodId": "pickup",
  "pickupPoint": "ABC123",
  "items": [{ "variantId": 202, "quantity": 1 }]
}
```

- `customerName`: trimmed string, 1–80 characters, no control characters.
- `email`: trimmed, valid address, at most 254 characters, with a fictional domain as described above.
- `deliveryMethodId`: exactly `pickup` or `courier`.
- `pickupPoint`: required for pickup; after trimming, 1–30 ASCII letters, digits or hyphens. For courier, omit it or send `null` or an empty string.
- `items`: 1–20 distinct variants. Each `variantId` is a positive integer and each `quantity` is an integer from 1 to 10. Combine duplicate variants before submitting.
- Do not send prices, product names, product IDs, totals or an account ID. Extra fields are ignored. The API resolves products from variant IDs, sorts items by variant ID and calculates prices itself.

Pickup costs EUR 9.99 and courier costs EUR 14.99. Both are free when the product subtotal is **at least EUR 200**. Line prices use the selected variant price. The server returns JSON numbers; the frontend formats them as currency.

## Purchase snapshot

At checkout the server reads the current catalogue and calculates line totals, subtotal, delivery and grand total in integer cents. The API still returns amounts in EUR. The order and its retry key are saved in one transaction.

`Orders.ResponseJson` records the purchased product and variant IDs, name, size, quantity, unit price, line total, delivery details and totals. History and details read these saved values even if the product is renamed, repriced or removed. A matching retry within 24 hours returns the saved confirmation before checking the current catalogue. A new purchase uses current prices and availability.

## Success

A new order returns `201 application/json`. A replay returns `200 application/json` with the original confirmation, including the original ID and timestamps. Both use `Cache-Control: no-store`. The `Idempotency-Replayed` header is `false` on creation and `true` on replay. There is no `Location` header.

```json
{
  "orderId": "31bdcd4b-1e4b-46c5-9d8b-1baaa1c61f40",
  "orderNumber": "2026-000001",
  "createdAt": "2026-11-16T20:00:00+00:00",
  "expiresAt": "2026-12-16T20:00:00+00:00",
  "isDemo": true,
  "currency": "EUR",
  "items": [{
    "productId": 1,
    "variantId": 202,
    "name": "Aura Bracelet",
    "size": "M",
    "unitPrice": 94.50,
    "quantity": 1,
    "lineTotal": 94.50
  }],
  "totalQuantity": 1,
  "totalPrice": 94.50,
  "deliveryMethodId": "pickup",
  "deliveryName": "Pickup point",
  "deliveryPrice": 9.99,
  "pickupPoint": "ABC123",
  "grandTotal": 104.49
}
```

The example ID is illustrative. The confirmation reflects prices at creation time, not later catalogue changes.

## Order numbers

New orders use an internal UUID (`orderId`) and a display string (`orderNumber`). Show the display string in checkout, search results, history and printouts. Legacy confirmations without a number fall back to their original `DEMO-` ID, including on replay.

The server increments `OrderCounters.LastNumber` for the UTC year and inserts the order into `Orders` in the same SQLite transaction. The sequence starts at 1 each year, padded to at least six digits. The unique index `IX_Orders_OrderNumber` covers the number in `ResponseJson`. Retries within the 24-hour key lifetime reuse the original number. Cleanup removes expired orders and preserves the counters.

## Account ownership

When accounts are enabled, the server associates a new order with the account identified by a valid session cookie. The submitted email is contact data, not proof of ownership. Without a valid session, or when accounts are disabled, the order is stored as a guest order. Existing orders are not reassigned.

Replays require the same normalized order details and the same owner: the same account, or a guest for an original guest order. An ownership mismatch returns `409 idempotency_conflict` without disclosing the original confirmation.

## Errors

Application errors use `application/problem+json`. Use the HTTP status and `code` for branching, not the wording of `title`. Validation errors include an `errors` object mapping fields to arrays of messages.

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `invalid_idempotency_key` | Missing or invalid idempotency key |
| 400 | `validation_failed` | Invalid fields, quantities, duplicate variants or delivery details |
| 400 | `invalid_request` | Invalid JSON or types; some protocol errors only include standard Problem Details fields |
| 409 | `items_unavailable` | Missing or unavailable variant; error keys are `variants.ID` |
| 409 | `idempotency_conflict` | Key already used with different details or a different owner |
| 429 | `rate_limited` | Too many attempts; `Retry-After` gives the wait in seconds |
| 500 | `server_error` | Unconfirmed outcome; retry with the same key |
| 503 | `checkout_unavailable` | Checkout is disabled. Keep the cart intact. |

An oversized request may return 413 and an unsupported content type may return 415. Proxies and network failures may return a different format or no response, so the UI needs a generic fallback.

## Retry behavior

1. After validation, generate a key and keep a snapshot of the request. Disable duplicate submissions while the request is in flight.
2. The lookup and insert are atomic, including concurrent attempts. The same key, owner and normalized details replay the original confirmation.
3. Network failures, timeouts and 500 responses do not prove that the order was not saved. Keep the key and snapshot, and retry unchanged under the same session state. Aborting a request does not undo a server write.
4. Do not automatically generate a new key after an idempotency conflict, or allow editing while the result is still uncertain. For a definite validation error, the user can correct the order and make a new attempt. After a 429, respect `Retry-After`.
5. Show confirmation and empty the cart only after a validated 200 or 201 response. Do not clear the cart merely because the request finished.
6. Do not retry indefinitely: after 24 hours, the old key can create a new order. The current pending attempt lives in the checkout component; restoring the local cart after a page reload does not restore that attempt.

An idempotency key is not a login credential or an authorization mechanism. Do not publish it.

## Limits and configuration

Only the exact string `false` disables demo mode. When `DEMO_MODE=false`, the order handler returns `503 checkout_unavailable` before allocating a number or saving an order. An unset variable defaults to simulated checkout. No setting enables live sales.

The API allows five POST attempts per minute per IP, using a fixed window with no queue. Retries and invalid POSTs count; catalogue GETs do not. The limit is per instance and resets on restart. Users behind the same NAT may share a limit. The API does not log order request bodies.

The local database defaults to `frontend-next/data/orders.db` when running Next.js from `frontend-next/`. Override it with `Orders__DatabasePath`. Compose mounts the persistent `order-data` volume at `/var/lib/luma-orders` (UID 1654). Keep the volume across releases to preserve orders, counters and replay records.

With `LUMA_BEHIND_PROXY=true`, the API reads `X-Luma-Client-IP` for rate limiting. Caddy overwrites this header on the private network. Keep the app accessible only through the trusted proxy.

The Luma backend uses `172.30.22.0/24`. Check for conflicts before changing the subnet and recreate only the affected Luma network and services. Leave TSM networks and databases alone. See the [deployment notes](../deploy/README.md).

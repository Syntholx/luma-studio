import { fulfilment } from "./orderStatus.ts";
import {
  IDEMPOTENCY_KEY_RETENTION_MS,
  ORDER_RETENTION_MS,
} from "./orderRetention.ts";
import { createHash, randomUUID } from "node:crypto";
import { products } from "./catalog.ts";
import { current } from "./accounts.ts";
import { orderDb, transaction } from "./db.ts";
import { accountsEnabled, readBody, problem } from "./http.ts";
import { demoMode } from "@/server/config.ts";

type Item = { variantId: number; quantity: number };
type Errors = Record<string, string[]>;
const trimmed = (v: unknown) => (typeof v === "string" ? v.trim() : "");
function normalize(body: Record<string, unknown>) {
  const errors: Errors = {};
  const customerName = trimmed(body.customerName);
  const email = trimmed(body.email);
  const deliveryMethodId = body.deliveryMethodId;
  const pickupPoint = trimmed(body.pickupPoint) || null;
  if (!customerName || customerName.length > 80 || /\p{Cc}/u.test(customerName))
    errors.customerName = ["Enter a fictional name (1–80 characters)."];
  if (
    email.length > 254 ||
    !/^[^@\s]+@[^@\s]+\.(test|invalid|example)$/i.test(email)
  )
    errors.email = ["Use a fictional email address, e.g. user@example.test."];
  if (deliveryMethodId !== "pickup" && deliveryMethodId !== "courier")
    errors.deliveryMethodId = ["Choose a supported delivery method."];
  if (
    deliveryMethodId === "pickup" &&
    !/^[a-z0-9-]{1,30}$/i.test(pickupPoint ?? "")
  )
    errors.pickupPoint = ["Enter a fictional pickup code."];
  if (deliveryMethodId === "courier" && pickupPoint)
    errors.pickupPoint = ["Leave the pickup code empty for courier delivery."];
  const items: Item[] = [];
  if (
    !Array.isArray(body.items) ||
    body.items.length < 1 ||
    body.items.length > 20
  )
    errors.items = ["An order must contain 1 to 20 different variants."];
  else
    for (const [i, item] of body.items.entries()) {
      if (
        !item ||
        !Number.isSafeInteger(item.variantId) ||
        item.variantId < 1 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        errors["items[" + i + "]"] = [
          "Provide a positive variant ID and a quantity from 1 to 10.",
        ];
      } else {
        if (items.some((x) => x.variantId === item.variantId))
          errors.items = ["List each variant once and combine its quantities."];
        items.push({ variantId: item.variantId, quantity: item.quantity });
      }
    }
  items.sort((a, b) => a.variantId - b.variantId);
  return {
    errors,
    request: { customerName, email, deliveryMethodId, pickupPoint, items },
  };
}

// Match the legacy System.Text.Json escaping for replay of orders created by ASP.NET.
function fingerprint(request: ReturnType<typeof normalize>["request"]) {
  const json = JSON.stringify(request)
    .replace(/\\(?:\\|")/g, (escape) =>
      escape.endsWith('"') ? "\\u0022" : escape,
    )
    .replace(
      /[\u007f-\uffff<>&'\x60+]/g,
      (c) =>
        "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0").toUpperCase(),
    );
  return createHash("sha256").update(json).digest("hex").toUpperCase();
}
function buildOrderSnapshot(
  request: ReturnType<typeof normalize>["request"],
  now: number,
) {
  const errors: Errors = {};
  let subtotalCents = 0;
  const items = request.items.flatMap(({ variantId, quantity }) => {
    const product = products.find((p) =>
      p.variants.some((v) => v.id === variantId),
    );
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !variant?.isAvailable) {
      errors["variants." + variantId] = [
        "This variant does not exist or is unavailable. Refresh the catalogue.",
      ];
      return [];
    }
    const unitCents = Math.round(variant.price * 100);
    const lineCents = unitCents * quantity;
    subtotalCents += lineCents;
    return [
      {
        productId: product.id,
        variantId,
        name: product.name,
        size: variant.size,
        unitPrice: unitCents / 100,
        quantity,
        lineTotal: lineCents / 100,
      },
    ];
  });
  const pickup = request.deliveryMethodId === "pickup";
  const deliveryCents = subtotalCents >= 20_000 ? 0 : pickup ? 999 : 1499;
  const expires = now + ORDER_RETENTION_MS;
  return {
    errors,
    expires,
    confirmation: {
      orderId: randomUUID(),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(expires).toISOString(),
      isDemo: true,
      currency: "EUR",
      items,
      totalQuantity: items.reduce((sum, line) => sum + line.quantity, 0),
      totalPrice: subtotalCents / 100,
      deliveryMethodId: request.deliveryMethodId,
      deliveryName: pickup ? "Pickup point" : "Courier",
      deliveryPrice: deliveryCents / 100,
      pickupPoint: request.pickupPoint,
      grandTotal: (subtotalCents + deliveryCents) / 100,
    },
  };
}

const purgeKeys = orderDb.prepare(
  "DELETE FROM IdempotencyKeys WHERE ExpiresAt<=?",
);
const purgeOrders = orderDb.prepare("DELETE FROM Orders WHERE ExpiresAt<=?");
function purge(now: number) {
  purgeKeys.run(now);
  purgeOrders.run(now);
}
purge(Date.now());
setInterval(() => {
  try {
    purge(Date.now());
  } catch {
    console.error("Order retention cleanup failed.");
  }
}, 60000).unref();
export async function placeOrder(req: Request) {
  if (!demoMode) {
    return problem(
      503,
      "checkout_unavailable",
      "Checkout is currently unavailable",
    );
  }
  const key = req.headers.get("Idempotency-Key")?.toLowerCase();
  if (!key || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(key))
    return problem(
      400,
      "invalid_idempotency_key",
      "A UUID Idempotency-Key header is required.",
    );
  const { errors, request } = normalize(await readBody(req));
  if (Object.keys(errors).length)
    return problem(
      400,
      "validation_failed",
      "Could not confirm your order.",
      errors,
    );
  const owner = accountsEnabled() ? ((await current(req))?.Id ?? null) : null;
  const hash = fingerprint(request);
  const result = transaction(orderDb, () => {
    const now = Date.now();
    purge(now);
    const old = orderDb
      .prepare(
        "SELECT RequestHash,AccountId,ResponseJson FROM IdempotencyKeys JOIN Orders USING (OrderId) WHERE IdempotencyKey=?",
      )
      .get(key);
    if (old) {
      if (old.AccountId !== owner || old.RequestHash !== hash)
        return { kind: "conflict" } as const;
      const saved = JSON.parse(String(old.ResponseJson));
      return {
        kind: "replayed",
        confirmation: {
          ...saved,
          orderNumber: saved.orderNumber ?? saved.orderId,
        },
      } as const;
    }
    const { errors, confirmation, expires } = buildOrderSnapshot(request, now);
    if (Object.keys(errors).length)
      return { kind: "unavailable", errors } as const;
    const orderNumber = nextOrderNumber(new Date(now).getUTCFullYear());
    const savedConfirmation = {
      ...confirmation,
      orderNumber,
    };
    orderDb
      .prepare(
        "INSERT INTO Orders(OrderId,ResponseJson,ExpiresAt,AccountId) VALUES (?,?,?,?)",
      )
      .run(
        confirmation.orderId,
        JSON.stringify(savedConfirmation),
        expires,
        owner,
      );
    orderDb
      .prepare(
        "INSERT INTO IdempotencyKeys(IdempotencyKey,RequestHash,OrderId,ExpiresAt) VALUES (?,?,?,?)",
      )
      .run(key, hash, confirmation.orderId, now + IDEMPOTENCY_KEY_RETENTION_MS);

    return { kind: "created", confirmation: savedConfirmation } as const;
  });
  if (result.kind === "conflict")
    return problem(
      409,
      "idempotency_conflict",
      "This key has already been used for different order details.",
    );
  if (result.kind === "unavailable")
    return problem(
      409,
      "items_unavailable",
      "Could not confirm your order.",
      result.errors,
    );
  const replay = result.kind === "replayed";
  return Response.json(result.confirmation, {
    status: replay ? 200 : 201,
    headers: { "Idempotency-Replayed": String(replay) },
  });
}

export async function getOrders(req: Request) {
  const account = await current(req);
  if (!account) return new Response(null, { status: 401 });
  const rows = orderDb
    .prepare(
      `SELECT ResponseJson, COALESCE((SELECT Status FROM OrderStatusEvents WHERE OrderId=Orders.OrderId ORDER BY EventId DESC LIMIT 1), 'Pending') AS Status FROM Orders WHERE AccountId=? AND ExpiresAt>? ORDER BY ExpiresAt DESC,rowid DESC`,
    )
    .all(account.Id, Date.now());
  return Response.json(
    rows.map((row) => {
      const { orderId, createdAt, currency, grandTotal, items, orderNumber } =
        JSON.parse(String(row.ResponseJson));
      return {
        orderId,
        status: row.Status,
        createdAt,
        currency,
        grandTotal,
        items,
        orderNumber: orderNumber ?? orderId,
      };
    }),
  );
}
function formatOrderNumber(year: number, lastNumber: number): string {
  return `${year}-${String(lastNumber).padStart(6, "0")}`;
}
function nextOrderNumber(year: number) {
  const result = orderDb
    .prepare(
      `INSERT INTO OrderCounters(Year,LastNumber)
VALUES (?, 1)
ON CONFLICT(Year)
DO UPDATE SET LastNumber = LastNumber +1
   RETURNING LastNumber`,
    )
    .get(year);
  if (!result || typeof result.LastNumber !== "number") {
    throw new Error("Could not generate order number");
  }
  return formatOrderNumber(year, result.LastNumber);
}

export async function getOrderDetails(req: Request, orderId: string) {
  const account = await current(req);
  if (!account) return new Response(null, { status: 401 });
  const row = orderDb
    .prepare(
      `SELECT ResponseJson, AccountId FROM Orders
       WHERE OrderId = ?
         AND (AccountId = ? OR ? = 1)
         AND ExpiresAt > ?`,
    )
    .get(orderId, account.Id, Number(account.IsAdmin), Date.now());
  if (!row) return new Response(null, { status: 404 });
  const data = JSON.parse(String(row.ResponseJson));
  const state = fulfilment(orderId, data.createdAt);
  return Response.json({
    ...data,
    status: state.status,
    statusHistory: state.statusHistory,
    ...(account.IsAdmin
      ? { isGuest: row.AccountId === null, nextStatus: state.nextStatus }
      : {}),
  });
}

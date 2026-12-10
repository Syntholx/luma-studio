import type { Express } from "express";
import { createHash, randomUUID } from "node:crypto";
import { products } from "./catalog.ts";
import { current } from "./accounts.ts";
import { orderDb, transaction } from "./db.ts";
import { limitAttempts, problem } from "./http.ts";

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
    errors.email = ["Use a fictional email address, e.g. demo@example.test."];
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
function price(request: ReturnType<typeof normalize>["request"], now: number) {
  const errors: Errors = {};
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
    return [
      {
        productId: product.id,
        variantId,
        name: product.name,
        size: variant.size,
        unitPrice: variant.price,
        quantity,
        lineTotal: variant.price * quantity,
      },
    ];
  });
  const totalPrice = items.reduce((sum, line) => sum + line.lineTotal, 0);
  const pickup = request.deliveryMethodId === "pickup";
  const deliveryPrice = totalPrice >= 200 ? 0 : pickup ? 9.99 : 14.99;
  const expires = now + 86400000;
  return {
    errors,
    expires,
    confirmation: {
      orderId: "DEMO-" + randomUUID().replaceAll("-", ""),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(expires).toISOString(),
      isDemo: true,
      currency: "EUR",
      items,
      totalQuantity: items.reduce((sum, line) => sum + line.quantity, 0),
      totalPrice,
      deliveryMethodId: request.deliveryMethodId,
      deliveryName: pickup ? "Pickup point" : "Courier",
      deliveryPrice,
      pickupPoint: request.pickupPoint,
      grandTotal: Math.round((totalPrice + deliveryPrice) * 100) / 100,
    },
  };
}
export function ordersApi(app: Express, accountsEnabled: boolean) {
  const purge = orderDb.prepare("DELETE FROM DemoOrders WHERE ExpiresAt<=?");
  purge.run(Date.now());
  setInterval(() => {
    try {
      purge.run(Date.now());
    } catch {
      console.error("Order retention cleanup failed.");
    }
  }, 60000).unref();
  app.post("/api/orders", limitAttempts(), async (req, res) => {
    const key = req.get("Idempotency-Key")?.toLowerCase();
    if (!key || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(key))
      return problem(
        res,
        400,
        "invalid_idempotency_key",
        "A UUID Idempotency-Key header is required.",
      );
    const { errors, request } = normalize(req.body ?? {});
    if (Object.keys(errors).length)
      return problem(
        res,
        400,
        "validation_failed",
        "Could not confirm the demo order.",
        errors,
      );
    const owner = accountsEnabled ? ((await current(req))?.Id ?? null) : null;
    const hash = fingerprint(request);
    const result = transaction(orderDb, () => {
      const now = Date.now();
      purge.run(now);
      const old = orderDb
        .prepare(
          "SELECT RequestHash,AccountId,ResponseJson FROM DemoOrders WHERE IdempotencyKey=?",
        )
        .get(key);
      if (old) {
        if (old.AccountId !== owner || old.RequestHash !== hash)
          return { kind: "conflict" } as const;
        return {
          kind: "replayed",
          confirmation: JSON.parse(String(old.ResponseJson)),
        } as const;
      }
      const { errors, confirmation, expires } = price(request, now);
      if (Object.keys(errors).length)
        return { kind: "unavailable", errors } as const;
      orderDb
        .prepare(
          "INSERT INTO DemoOrders(IdempotencyKey,RequestHash,ResponseJson,ExpiresAt,AccountId) VALUES (?,?,?,?,?)",
        )
        .run(key, hash, JSON.stringify(confirmation), expires, owner);
      return { kind: "created", confirmation } as const;
    });
    if (result.kind === "conflict")
      return problem(
        res,
        409,
        "idempotency_conflict",
        "This key has already been used for different order details.",
      );
    if (result.kind === "unavailable")
      return problem(
        res,
        409,
        "items_unavailable",
        "Could not confirm the demo order.",
        result.errors,
      );
    const replay = result.kind === "replayed";
    return res
      .set("Idempotency-Replayed", String(replay))
      .status(replay ? 200 : 201)
      .json(result.confirmation);
  });
  if (accountsEnabled)
    app.get("/api/account/orders", async (req, res) => {
      const account = await current(req);
      if (!account) return res.sendStatus(401);
      const rows = orderDb
        .prepare(
          "SELECT ResponseJson FROM DemoOrders WHERE AccountId=? AND ExpiresAt>? ORDER BY ExpiresAt DESC,rowid DESC",
        )
        .all(account.Id, Date.now());
      return res.json(
        rows.map((row) => {
          const { orderId, createdAt, currency, grandTotal, items } =
            JSON.parse(String(row.ResponseJson));
          return { orderId, createdAt, currency, grandTotal, items };
        }),
      );
    });
}

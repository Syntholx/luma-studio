import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { isOrderConfirmation } from "../services/orders.ts";

const order = {
  customerName: "Demo",
  email: "demo@example.test",
  deliveryMethodId: "courier",
  items: [{ variantId: 202, quantity: 2 }],
};

async function createFixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "luma-http-"));
  let stop: (() => Promise<void>) | undefined;
  t.after(async () => {
    await stop?.();
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });

  async function start(startTime?: string, demoMode?: string) {
    await stop?.();
    // Shift only the test server clock, keeping it ticking for timeouts.
    const clock = startTime
      ? [
          "--import",
          "data:text/javascript," +
            encodeURIComponent(
              `const now = Date.now; const offset = ${Date.parse(startTime)} - now();
           Date.now = () => now() + offset;`,
            ),
        ]
      : [];
    const child = spawn(
      process.execPath,
      [
        ...clock,
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "0",
      ],
      {
        env: {
          ...process.env,
          DEMO_MODE: demoMode,
          Accounts__Enabled: "true",
          Accounts__DatabasePath: join(dir, "accounts.db"),
          Orders__DatabasePath: join(dir, "orders.db"),
        },
        stdio: ["ignore", "pipe", "inherit"],
      },
    );
    const closed = once(child, "close");
    stop = async () => {
      child.kill();
      await closed;
    };
    let output = "";
    let port = "";
    for await (const chunk of child.stdout!.iterator({
      destroyOnReturn: false,
    })) {
      output += chunk;
      port = output.match(/127\.0\.0\.1:(\d+)/)?.[1] ?? "";
      if (port && output.includes("Ready")) break;
    }
    child.stdout!.resume();
    assert.ok(port && output.includes("Ready"), output);
    const call = (
      path: string,
      method = "GET",
      body?: unknown,
      headers: Record<string, string> = {},
    ) =>
      fetch("http://127.0.0.1:" + port + "/api/" + path, {
        method,
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      });
    const origin = "http://127.0.0.1:" + port;
    return { call, origin };
  }
  return { dir, start };
}

test("disabled demo mode blocks checkout without allocating an order number", async (t) => {
  const { dir, start } = await createFixture(t);
  const { call } = await start(undefined, "false");
  const response = await call("orders", "POST", order, {
    "Idempotency-Key": randomUUID(),
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "checkout_unavailable");

  const db = new DatabaseSync(join(dir, "orders.db"), { readOnly: true });
  try {
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM Orders").get()?.n, 0);
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM OrderCounters").get()?.n,
      0,
    );
  } finally {
    db.close();
  }
});

test("catalogue, sessions, address isolation, guest checkout and order replay", async (t) => {
  const { dir, start } = await createFixture(t);
  const { call, origin } = await start();
  for (const page of [
    "/",
    "/account/address",
    "/account/orders",
    "/products/aura-bracelet",
    "/checkout",
    "/cart",
    "/changelog",
    "/register",
    "/login",
  ]) {
    const res = await fetch(origin + page);
    assert.equal(res.status, 200, page);
    const html = await res.text();
    const nonce = res.headers
      .get("content-security-policy")
      ?.match(/'nonce-([^']+)'/)?.[1];
    assert.ok(nonce && html.includes('nonce="' + nonce + '"'), page);
  }
  const redirect = await fetch(origin + "/produkty/bransoletka-aura", {
    redirect: "manual",
  });
  assert.equal(redirect.headers.get("location"), "/products/aura-bracelet");
  assert.equal(
    (await fetch(origin + "/images/products/aura-bracelet.webp")).status,
    200,
  );
  const credentials = {
    email: order.email,
    password: "a long demo password",
  };
  const addr = { streetAddress: "Demo 12", postalCode: "1234", city: "Oss" };
  assert.equal((await (await call("products")).json()).length, 3);
  assert.equal((await call("products/aura-bracelet")).status, 200);
  assert.equal((await call("account/address")).status, 401);
  const response = await call("admin/summary");
  assert.equal(response.status, 401);
  const register = await call("auth/register", "POST", credentials);
  assert.equal(register.status, 201);
  const registeredAccount = await register.json();
  assert.equal(registeredAccount.isAdmin, false);
  const cookie = register.headers.get("set-cookie")!.split(";")[0];
  const auth = { cookie };
  assert.equal(
    (await call("admin/summary", "GET", undefined, auth)).status,
    403,
  );
  const accountDb = new DatabaseSync(join(dir, "accounts.db"));
  accountDb
    .prepare("UPDATE Accounts SET IsAdmin = 1 WHERE Email = ?")
    .run(credentials.email);
  accountDb.close();
  const administrator = await call("auth/me", "GET", undefined, auth);
  assert.equal(administrator.status, 200);
  const hasAdmin = await administrator.json();
  assert.equal(hasAdmin.isAdmin, true);
  const adminSummary = await call("admin/summary", "GET", undefined, auth);
  assert.equal(adminSummary.status, 200);
  const admin = await adminSummary.json();
  assert.deepEqual(admin, {
    activeOrderCount: 0,
    registeredAccountCount: 1,
    productCount: 3,
    totalOrderValue: 0,
  });
  assert.equal(
    (await call("account/address", "GET", undefined, auth)).status,
    204,
  );
  assert.deepEqual(
    await (await call("account/address", "PUT", addr, auth)).json(),
    addr,
  );
  assert.deepEqual(
    await (await call("account/address", "GET", undefined, auth)).json(),
    addr,
  );
  const second = await call("auth/register", "POST", {
    ...credentials,
    email: "second@example.test",
  });
  const other = { cookie: second.headers.get("set-cookie")!.split(";")[0] };
  assert.equal(
    (await call("account/address", "GET", undefined, other)).status,
    204,
  );
  const key = { "Idempotency-Key": randomUUID() };
  const created = await call("orders", "POST", order, { ...auth, ...key });
  assert.equal(created.status, 201);
  const confirmation = await created.json();
  assert.equal(confirmation.grandTotal, 203.99);
  const year = new Date(confirmation.createdAt).getUTCFullYear();
  assert.equal(confirmation.orderNumber, year + "-000001");
  assert.notEqual(confirmation.orderNumber, confirmation.orderId);
  const replay = await call("orders", "POST", order, { ...auth, ...key });
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), confirmation);
  const adminSummaryAfter = await call("admin/summary", "GET", undefined, auth);
  assert.equal(adminSummaryAfter.status, 200);
  const summaryData = await adminSummaryAfter.json();
  assert.deepEqual(summaryData, {
    activeOrderCount: 1,
    registeredAccountCount: 2,
    productCount: 3,
    totalOrderValue: 203.99,
  });
  assert.equal((await call("orders", "POST", order, key)).status, 409);
  const guest = await call("orders", "POST", order, {
    "Idempotency-Key": randomUUID(),
  });
  assert.equal(guest.status, 201);
  const guestOrder = await guest.json();
  const guestYear = new Date(guestOrder.createdAt).getUTCFullYear();
  assert.equal(
    guestOrder.orderNumber,
    guestYear + (guestYear === year ? "-000002" : "-000001"),
  );
  const history = await (
    await call("account/orders", "GET", undefined, auth)
  ).json();
  assert.equal(history.length, 1);
  assert.equal(history[0].orderId, confirmation.orderId);
  assert.equal(history[0].orderNumber, confirmation.orderNumber);
  assert.deepEqual(
    await (await call("account/orders", "GET", undefined, other)).json(),
    [],
  );

  assert.equal(
    (
      await call("auth/logout", "POST", undefined, {
        ...auth,
        "X-Luma-Action": "logout",
      })
    ).status,
    204,
  );
  assert.equal((await call("auth/me", "GET", undefined, auth)).status, 401);
  const login = await call("auth/login", "POST", credentials);
  assert.equal(login.status, 200);
  const loggedAccount = await login.json();
  assert.equal(loggedAccount.isAdmin, true);

  assert.equal((await call("products", "POST", {})).status, 405);
  const unavailable = await call(
    "orders",
    "POST",
    {
      ...order,
      items: [{ variantId: 203, quantity: 1 }],
    },
    { "Idempotency-Key": randomUUID() },
  );
  assert.equal(unavailable.status, 409);
  assert.equal((await unavailable.json()).code, "items_unavailable");
  const limited = await call("orders", "POST", order, {
    "Idempotency-Key": randomUUID(),
  });
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.get("Retry-After"));
});

type Fixture = Awaited<ReturnType<typeof createFixture>>;
type Server = Awaited<ReturnType<Fixture["start"]>>;

async function placeGuestOrder({ call }: Server) {
  const response = await call("orders", "POST", order, {
    "Idempotency-Key": randomUUID(),
  });
  assert.equal(response.status, 201);
  return (await response.json()).orderNumber;
}

test("replaying a legacy order preserves its ID without allocating a number", async (t) => {
  const { dir, start } = await createFixture(t);
  const server = await start("2026-06-01T12:00:00Z");
  const key = { "Idempotency-Key": randomUUID() };
  const created = await server.call("orders", "POST", order, key);
  assert.equal(created.status, 201);
  const legacy = await created.json();
  const originalId = legacy.orderId;
  legacy.orderId = "DEMO-" + randomUUID().replaceAll("-", "");
  delete legacy.orderNumber;

  const db = new DatabaseSync(join(dir, "orders.db"));
  try {
    db.exec("BEGIN; PRAGMA defer_foreign_keys=ON");
    db.prepare(
      "UPDATE Orders SET OrderId=?, ResponseJson=? WHERE OrderId=?",
    ).run(legacy.orderId, JSON.stringify(legacy), originalId);
    db.prepare("UPDATE IdempotencyKeys SET OrderId=? WHERE OrderId=?").run(
      legacy.orderId,
      originalId,
    );
    db.exec("COMMIT");
  } finally {
    db.close();
  }

  const replay = await server.call("orders", "POST", order, key);
  assert.equal(replay.status, 200);
  const confirmation = await replay.json();
  assert.deepEqual(confirmation, { ...legacy, orderNumber: legacy.orderId });
  assert.ok(isOrderConfirmation(confirmation));
  assert.equal(await placeGuestOrder(server), "2026-000002");
});

test("order numbers survive expiry, cleanup and a server restart", async (t) => {
  const { dir, start } = await createFixture(t);
  const server = await start("2026-06-01T12:00:00Z");
  assert.equal(await placeGuestOrder(server), "2026-000001");
  assert.equal(await placeGuestOrder(server), "2026-000002");

  const db = new DatabaseSync(join(dir, "orders.db"));
  try {
    assert.equal(
      db.prepare("UPDATE Orders SET ExpiresAt = 0").run().changes,
      2,
    );
    assert.equal(await placeGuestOrder(server), "2026-000003");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM Orders").get()?.n, 1);
  } finally {
    db.close();
  }
  const restarted = await start("2026-06-01T12:30:00Z");
  assert.equal(await placeGuestOrder(restarted), "2026-000004");
});

test("order numbers start at one in a new UTC year", async (t) => {
  const { start } = await createFixture(t);
  const december = await start("2026-12-31T23:50:00Z");
  assert.equal(await placeGuestOrder(december), "2026-000001");
  const january = await start("2027-01-01T00:10:00Z");
  assert.equal(await placeGuestOrder(january), "2027-000001");
  assert.equal(await placeGuestOrder(january), "2027-000002");
});
test("assigns distinct order numbers to concurrent checkouts", async (t) => {
  const { start } = await createFixture(t);
  const server = await start("2026-06-01T12:00:00Z");
  const orderNumbers = await Promise.all([
    placeGuestOrder(server),
    placeGuestOrder(server),
  ]);
  assert.deepEqual(orderNumbers.sort(), ["2026-000001", "2026-000002"]);
});

function pending<T extends { createdAt: string }>(confirmation: T) {
  return {
    ...confirmation,
    status: "Pending",
    statusHistory: [{ status: "Pending", changedAt: confirmation.createdAt }],
  };
}

test("restricts order details to the owner and administrators until expiry", async (t) => {
  const { dir, start } = await createFixture(t);
  const { call } = await start();

  async function register(email: string) {
    const response = await call("auth/register", "POST", {
      email,
      password: "a long demo password",
    });
    assert.equal(response.status, 201);
    return { cookie: response.headers.get("set-cookie")!.split(";")[0] };
  }

  async function place(auth = {}) {
    const response = await call("orders", "POST", order, {
      ...auth,
      "Idempotency-Key": randomUUID(),
    });
    assert.equal(response.status, 201);
    const data: unknown = await response.json();
    assert.ok(isOrderConfirmation(data));
    return data;
  }

  async function check(
    id: string,
    auth: Record<string, string>,
    status: number,
    expected?: unknown,
  ) {
    const response = await call("orders/" + id, "GET", undefined, auth);
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    if (status === 200) assert.deepEqual(await response.json(), expected);
    else assert.equal(await response.text(), "");
  }

  const owner = await register("owner@example.test");
  const other = await register("other@example.test");
  const owned = pending(await place(owner));
  const guest = pending(await place());
  const missing = randomUUID();
  await check(owned.orderId, {}, 401);
  await check(owned.orderId, owner, 200, owned);
  await check(owned.orderId, other, 404);
  await check(guest.orderId, owner, 404);
  await check(missing, owner, 404);

  const accounts = new DatabaseSync(join(dir, "accounts.db"));
  try {
    accounts
      .prepare("UPDATE Accounts SET IsAdmin = 1 WHERE Email = ?")
      .run("other@example.test");
  } finally {
    accounts.close();
  }
  await check(owned.orderId, other, 200, {
    ...owned,
    nextStatus: "Processing",
    isGuest: false,
  });
  await check(guest.orderId, other, 200, {
    ...guest,
    nextStatus: "Processing",
    isGuest: true,
  });
  await check(missing, other, 404);

  const orders = new DatabaseSync(join(dir, "orders.db"));
  try {
    orders
      .prepare("UPDATE Orders SET ExpiresAt = 0 WHERE AccountId IS NOT NULL")
      .run();
  } finally {
    orders.close();
  }
  await check(owned.orderId, owner, 404);
  await check(owned.orderId, other, 404);
  await check(guest.orderId, other, 200, {
    ...guest,
    nextStatus: "Processing",
    isGuest: true,
  });
});

test("migration preserves guest and account orders, IDs and original deadlines across restarts", async (t) => {
  const { dir, start } = await createFixture(t);
  const db = new DatabaseSync(join(dir, "orders.db"));
  try {
    db.exec(`CREATE TABLE Orders (IdempotencyKey TEXT PRIMARY KEY, RequestHash TEXT NOT NULL,
    ResponseJson TEXT NOT NULL, ExpiresAt INTEGER NOT NULL, AccountId TEXT)`);
    const createdAt = "2026-06-01T10:00:00.123Z";
    const retryDeadline = Date.parse("2026-06-02T10:00:00.123Z");
    const expiresAt = "2026-07-01T10:00:00.123Z";
    for (const [id, owner] of [
      ["guest", null],
      ["owned", "account"],
    ]) {
      const json = JSON.stringify({
        orderId: id,
        createdAt,
        expiresAt: new Date(retryDeadline).toISOString(),
      });
      db.prepare("INSERT INTO Orders VALUES (?,?,?,?,?)").run(
        id,
        "hash",
        json,
        retryDeadline,
        owner,
      );
    }
    async function boot(time: string) {
      const { call } = await start(time);
      assert.equal((await call("account/orders")).status, 401);
    }
    await boot("2026-06-01T18:00:00Z");
    const rows = db.prepare("SELECT * FROM Orders ORDER BY OrderId").all();
    assert.deepEqual(
      rows.map((r) => [r.OrderId, r.AccountId]),
      [
        ["guest", null],
        ["owned", "account"],
      ],
    );
    for (const row of rows) {
      assert.equal(row.ExpiresAt, Date.parse(expiresAt));
      assert.deepEqual(JSON.parse(String(row.ResponseJson)), {
        orderId: row.OrderId,
        createdAt,
        expiresAt,
      });
    }
    assert.deepEqual(
      db
        .prepare("SELECT * FROM IdempotencyKeys ORDER BY OrderId")
        .all()
        .map((r) => [r.IdempotencyKey, r.RequestHash, r.OrderId, r.ExpiresAt]),
      ["guest", "owned"].map((id) => [id, "hash", id, retryDeadline]),
    );
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    await boot("2026-06-02T10:01:00Z");
    assert.deepEqual(db.prepare("SELECT * FROM IdempotencyKeys").all(), []);
    assert.deepEqual(
      db.prepare("SELECT * FROM Orders ORDER BY OrderId").all(),
      rows,
    );
    await boot("2026-07-01T10:01:00Z");
    assert.deepEqual(db.prepare("SELECT * FROM Orders").all(), []);
  } finally {
    db.close();
  }
});

test("reusing an expired key creates a new order and keeps the original in account history", async (t) => {
  const { start } = await createFixture(t);
  const { call } = await start("2026-06-01T10:00:00Z");
  const credentials = {
    email: "retry@example.test",
    password: "a long demo password",
  };
  const registered = await call("auth/register", "POST", credentials);
  const key = randomUUID();
  const first = await call("orders", "POST", order, {
    cookie: registered.headers.get("set-cookie")!.split(";")[0],
    "Idempotency-Key": key,
  });
  assert.equal(first.status, 201);
  const original = await first.json();
  assert.equal(
    Date.parse(original.expiresAt) - Date.parse(original.createdAt),
    30 * 86400000,
  );
  const next = await start("2026-06-02T10:01:00Z");
  const login = await next.call("auth/login", "POST", credentials);
  const auth = { cookie: login.headers.get("set-cookie")!.split(";")[0] };
  const second = await next.call("orders", "POST", order, {
    ...auth,
    "Idempotency-Key": key,
  });
  assert.equal(second.status, 201);
  const latest = await second.json();
  assert.notEqual(latest.orderId, original.orderId);
  const history = await next.call("account/orders", "GET", undefined, auth);
  assert.deepEqual(
    (await history.json()).map((r: { orderId: string }) => r.orderId),
    [latest.orderId, original.orderId],
  );
  const details = await next.call(
    "orders/" + original.orderId,
    "GET",
    undefined,
    auth,
  );
  assert.deepEqual(await details.json(), pending(original));
});

test("only admins can advance fulfilment once per stage, with a durable audit trail", async (t) => {
  const { dir, start } = await createFixture(t);
  const { call } = await start();
  async function register(email: string) {
    const res = await call("auth/register", "POST", {
      email,
      password: "a long demo password",
    });
    assert.equal(res.status, 201);
    return { cookie: res.headers.get("set-cookie")!.split(";")[0] };
  }
  const customer = await register("customer@example.test");
  const admin = await register("admin@example.test");
  const accounts = new DatabaseSync(join(dir, "accounts.db"));
  let actor;
  try {
    actor = accounts
      .prepare("UPDATE Accounts SET IsAdmin=1 WHERE Email=? RETURNING Id")
      .get("admin@example.test")?.Id;
    assert.ok(actor);
  } finally {
    accounts.close();
  }
  const key = { "Idempotency-Key": randomUUID(), ...customer };
  const created = await call("orders", "POST", order, key);
  assert.equal(created.status, 201);
  const confirmation = await created.json();
  const id = confirmation.orderId;
  const patch = (
    expectedStatus: string,
    status: string,
    auth: Record<string, string> = admin,
    orderId = id,
  ) =>
    call(
      "admin/orders/" + orderId + "/status",
      "PATCH",
      { expectedStatus, status, actorId: "ignored" },
      auth,
    );
  async function rejected(res: Response, status: number, code: string) {
    assert.equal(res.status, status);
    assert.equal((await res.json()).code, code);
  }
  await rejected(
    await patch("Pending", "Processing", {}),
    401,
    "not_authenticated",
  );
  await rejected(
    await patch("Pending", "Processing", customer),
    403,
    "forbidden",
  );
  await rejected(
    await patch("Pending", "Processing", admin, randomUUID()),
    404,
    "order_not_found",
  );
  await rejected(await patch("Pending", "Unknown"), 400, "invalid_status");
  await rejected(await patch("Pending", "Shipped"), 409, "invalid_transition");
  const pair = await Promise.all([
    patch("Pending", "Processing"),
    patch("Pending", "Processing"),
  ]);
  pair.sort((a, b) => a.status - b.status);
  assert.equal(pair[0].status, 200);
  assert.equal((await pair[0].json()).nextStatus, "Shipped");
  await rejected(pair[1], 409, "stale_status");
  await rejected(
    await patch("Processing", "Pending"),
    409,
    "invalid_transition",
  );
  const shipped = await patch("Processing", "Shipped");
  assert.equal(shipped.status, 200);
  const delivered = await patch("Shipped", "Delivered");
  assert.equal(delivered.status, 200);
  assert.equal(delivered.headers.get("cache-control"), "no-store");
  const final = await delivered.json();
  assert.equal(final.status, "Delivered");
  assert.equal(final.nextStatus, null);
  await rejected(
    await patch("Delivered", "Delivered"),
    409,
    "invalid_transition",
  );

  const restarted = await start();
  const store = new DatabaseSync(join(dir, "orders.db"));
  try {
    const events = store
      .prepare(
        "SELECT Status,ChangedAt,ActorId FROM OrderStatusEvents WHERE OrderId=? ORDER BY EventId",
      )
      .all(id);
    assert.deepEqual(
      events.map((e) => e.Status),
      ["Processing", "Shipped", "Delivered"],
    );
    for (const event of events) {
      assert.equal(event.ActorId, actor);
      assert.ok(Number.isFinite(Date.parse(String(event.ChangedAt))));
    }
    const statusHistory = [
      { status: "Pending", changedAt: confirmation.createdAt },
      ...events.map((e) => ({ status: e.Status, changedAt: e.ChangedAt })),
    ];
    assert.deepEqual(final.statusHistory, statusHistory);
    const details = await restarted.call(
      "orders/" + id,
      "GET",
      undefined,
      customer,
    );
    assert.deepEqual(await details.json(), {
      ...confirmation,
      status: "Delivered",
      statusHistory,
    });
    const history = await restarted.call(
      "account/orders",
      "GET",
      undefined,
      customer,
    );
    assert.equal((await history.json())[0].status, "Delivered");
    const retry = await restarted.call("orders", "POST", order, key);
    assert.equal(retry.status, 200);
    assert.deepEqual(await retry.json(), confirmation);
    store.prepare("UPDATE Orders SET ExpiresAt=0 WHERE OrderId=?").run(id);
    const expired = await restarted.call(
      "admin/orders/" + id + "/status",
      "PATCH",
      { expectedStatus: "Delivered", status: "Pending" },
      admin,
    );
    await rejected(expired, 404, "order_not_found");
    await placeGuestOrder(restarted);
    assert.equal(
      store.prepare("SELECT COUNT(*) AS n FROM OrderStatusEvents").get()?.n,
      0,
    );
  } finally {
    store.close();
  }
});

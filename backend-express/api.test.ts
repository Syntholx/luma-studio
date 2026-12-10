import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

test("catalogue, sessions, address isolation, guest checkout and order replay", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "luma-http-"));
  process.env.Accounts__DatabasePath = join(dir, "accounts.db");
  process.env.Orders__DatabasePath = join(dir, "orders.db");
  process.env.Accounts__Enabled = "true";
  process.env.PORT = "0";
  const { server } = await import("./server.ts");
  if (!server.listening) await once(server, "listening");
  const bound = server.address();
  assert.ok(bound && typeof bound !== "string");
  t.after(async () => {
    await new Promise<void>((done, fail) =>
      server.close((err) => (err ? fail(err) : done())),
    );
    const { prisma, orderDb, accountDb } = await import("./db.ts");
    await prisma.$disconnect();
    orderDb.close();
    accountDb.close();
    await rm(dir, { recursive: true, force: true });
  });
  const call = (
    path: string,
    method = "GET",
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    fetch("http://127.0.0.1:" + bound.port + "/api/" + path, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  const credentials = {
    email: "demo@example.test",
    password: "a long demo password",
  };
  const order = {
    customerName: "Demo",
    email: credentials.email,
    deliveryMethodId: "courier",
    items: [{ variantId: 202, quantity: 2 }],
  };
  const addr = { streetAddress: "Demo 12", postalCode: "1234", city: "Oss" };
  assert.equal((await (await call("products")).json()).length, 3);
  assert.equal((await call("products/aura-bracelet")).status, 200);
  assert.equal((await call("account/address")).status, 401);
  const register = await call("auth/register", "POST", credentials);
  assert.equal(register.status, 201);
  const cookie = register.headers.get("set-cookie")!.split(";")[0];
  const auth = { cookie };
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
  const replay = await call("orders", "POST", order, { ...auth, ...key });
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), confirmation);
  assert.equal((await call("orders", "POST", order, key)).status, 409);
  assert.equal(
    (await call("orders", "POST", order, { "Idempotency-Key": randomUUID() }))
      .status,
    201,
  );
  assert.equal(
    (await (await call("account/orders", "GET", undefined, auth)).json())[0]
      .orderId,
    confirmation.orderId,
  );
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
  assert.equal((await call("auth/login", "POST", credentials)).status, 200);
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

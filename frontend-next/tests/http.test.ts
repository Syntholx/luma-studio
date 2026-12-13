import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

test("catalogue, sessions, address isolation, guest checkout and order replay", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "luma-http-"));
  const child = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"],
    {
      env: {
        ...process.env,
        Accounts__Enabled: "true",
        Accounts__DatabasePath: join(dir, "accounts.db"),
        Orders__DatabasePath: join(dir, "orders.db"),
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  const closed = once(child, "exit");
  t.after(async () => {
    child.kill();
    await closed;
    await rm(dir, { recursive: true, force: true });
  });
  let output = "";
  let port = "";
  for await (const chunk of child.stdout!) {
    output += chunk;
    port = output.match(/127\.0\.0\.1:(\d+)/)?.[1] ?? "";
    if (port && output.includes("Ready")) break;
  }
  assert.ok(port, output);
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
    .prepare("UPDATE DemoAccounts SET IsAdmin = 1 WHERE Email = ?")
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

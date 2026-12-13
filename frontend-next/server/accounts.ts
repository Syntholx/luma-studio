import {
  createHash,
  randomBytes,
  randomUUID,
  pbkdf2,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { accountDb, prisma, transaction } from "./db.ts";
import { readBody, problem } from "./http.ts";

const derive = promisify(pbkdf2);
const cookie = "__Host-luma-session";
const settings = {
  secure: true,
  httpOnly: true,
  sameSite: "strict",
  path: "/",
} as const;
const hash = (token: string) =>
  createHash("sha256").update(token, "ascii").digest("hex").toUpperCase();
function sessionHash(req: Request) {
  const pair = req.headers
    .get("cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookie + "="));
  const token = pair?.slice(cookie.length + 1);
  return token && /^[a-f0-9]{64}$/i.test(token) ? hash(token) : "";
}

export async function current(req: Request) {
  return currentFromToken(readToken(req));
}
export async function currentFromToken(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
  const key = hash(token);
  const session = await prisma.demoSessions.findUnique({
    where: { TokenHash: key },
    select: {
      ExpiresAt: true,
      DemoAccounts: { select: { Id: true, Email: true, IsAdmin: true } },
    },
  });
  return session && session.ExpiresAt > BigInt(Date.now())
    ? session.DemoAccounts
    : null;
}
function readToken(req: Request) {
  const pair = req.headers
    .get("cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookie + "="));
  return pair?.slice(cookie.length + 1);
}
// Identity V3: marker, PRF, iteration count and salt length (network byte order).
async function passwordHash(password: string) {
  const salt = randomBytes(16);
  const header = Buffer.alloc(13);
  header[0] = 1;
  header.writeUInt32BE(2, 1);
  header.writeUInt32BE(210000, 5);
  header.writeUInt32BE(salt.length, 9);
  return Buffer.concat([
    header,
    salt,
    await derive(password, salt, 210000, 32, "sha512"),
  ]).toString("base64");
}
const dummyHash = passwordHash(randomBytes(32).toString("hex"));
async function matches(password: string, stored: string) {
  const data = Buffer.from(stored, "base64");
  if (data.length < 45 || data[0] !== 1) return false;
  const algo = ["sha1", "sha256", "sha512"][data.readUInt32BE(1)];
  const rounds = data.readUInt32BE(5);
  const end = 13 + data.readUInt32BE(9);
  if (!algo || !rounds || end < 29 || end + 16 > data.length) return false;
  return timingSafeEqual(
    data.subarray(end),
    await derive(
      password,
      data.subarray(13, end),
      rounds,
      data.length - end,
      algo,
    ),
  );
}
function insertSession(req: Request, id: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 8 * 3600000);
  accountDb
    .prepare("DELETE FROM DemoSessions WHERE ExpiresAt <= ? OR TokenHash = ?")
    .run(Date.now(), sessionHash(req));
  accountDb
    .prepare(
      "DELETE FROM DemoSessions WHERE AccountId=? AND TokenHash NOT IN (SELECT TokenHash FROM DemoSessions WHERE AccountId=? ORDER BY ExpiresAt DESC,rowid DESC LIMIT 4)",
    )
    .run(id, id);
  accountDb
    .prepare(
      "INSERT INTO DemoSessions(TokenHash,AccountId,ExpiresAt) VALUES (?,?,?)",
    )
    .run(hash(token), id, expires.getTime());
  return { token, expires };
}
async function credentials(req: Request) {
  const { email, password } = await readBody(req);
  const normalized =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  return {
    email:
      /^[\x21-\x7e]+$/.test(normalized) &&
      /^[^\s@<>]+@[^\s@<>]+\.(test|invalid|example)$/.test(normalized) &&
      normalized.length <= 254
        ? normalized
        : "",
    password:
      typeof password === "string" &&
      password.length >= 12 &&
      password.length <= 128
        ? password
        : "",
  };
}
export async function register(req: Request) {
  const { email, password } = await credentials(req);
  const errors: Record<string, string[]> = {};
  if (!email)
    errors.email = ["Use a fictional email address, e.g. demo@example.test."];
  if (!password.trim())
    errors.password = ["Use a unique demo password of 12–128 characters."];
  if (Object.keys(errors).length)
    return problem(400, "validation_failed", "Invalid registration.", errors);
  const id = randomUUID().replaceAll("-", "");
  const stored = await passwordHash(password);
  const result = transaction(accountDb, () => {
    if (
      accountDb.prepare("SELECT 1 FROM DemoAccounts WHERE Email=?").get(email)
    )
      return "email_taken";
    if (
      Number(
        accountDb.prepare("SELECT COUNT(*) AS n FROM DemoAccounts").get()?.n,
      ) >= 500
    )
      return "account_limit";
    accountDb
      .prepare("INSERT INTO DemoAccounts(Id,Email,PasswordHash) VALUES (?,?,?)")
      .run(id, email, stored);
    return insertSession(req, id);
  });
  if (result === "email_taken")
    return problem(409, result, "This demo email is already registered.");
  if (result === "account_limit")
    return problem(503, result, "The demo account limit has been reached.");
  const response = NextResponse.json(
    { id, email, isAdmin: false },
    { status: 201 },
  );
  response.cookies.set(cookie, result.token, {
    ...settings,
    expires: result.expires,
  });
  return response;
}

export async function login(req: Request) {
  const { email, password } = await credentials(req);
  const account = email
    ? await prisma.demoAccounts.findUnique({ where: { Email: email } })
    : null;
  const valid =
    password &&
    (await matches(password, account?.PasswordHash ?? (await dummyHash)));
  if (!valid || !account)
    return problem(401, "invalid_credentials", "Invalid email or password.");
  const session = transaction(accountDb, () => insertSession(req, account.Id));
  const response = NextResponse.json({
    id: account.Id,
    email: account.Email,
    isAdmin: account.IsAdmin,
  });
  response.cookies.set(cookie, session.token, {
    ...settings,
    expires: session.expires,
  });
  return response;
}

export async function getMe(req: Request) {
  const account = await current(req);
  return account
    ? Response.json({
        id: account.Id,
        email: account.Email,
        isAdmin: account.IsAdmin,
      })
    : problem(401, "not_authenticated", "Sign in to continue.");
}

export async function logout(req: Request) {
  if (req.headers.get("X-Luma-Action") !== "logout")
    return problem(400, "invalid_request", "Missing logout action header.");
  accountDb
    .prepare("DELETE FROM DemoSessions WHERE TokenHash=?")
    .run(sessionHash(req));
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(cookie, "", { ...settings, expires: new Date(0) });
  return response;
}

export async function getAddress(req: Request) {
  const account = await current(req);
  if (!account) return new Response(null, { status: 401 });
  const address = await prisma.demoAddresses.findUnique({
    where: { AccountId: account.Id },
  });
  return address
    ? Response.json({
        streetAddress: address.StreetAddress,
        postalCode: address.PostalCode,
        city: address.City,
      })
    : new Response(null, { status: 204 });
}

export async function saveAddress(req: Request) {
  const account = await current(req);
  if (!account) return new Response(null, { status: 401 });
  const { streetAddress, postalCode, city } = await readBody(req);
  if (
    ![streetAddress, postalCode, city].every(
      (s) => typeof s === "string" && s.trim(),
    )
  )
    return new Response(null, { status: 400 });
  const data = {
    StreetAddress: streetAddress.trim(),
    PostalCode: postalCode.trim(),
    City: city.trim(),
  };
  await prisma.demoAddresses.upsert({
    where: { AccountId: account.Id },
    create: { AccountId: account.Id, ...data },
    update: data,
  });
  return Response.json({
    streetAddress: data.StreetAddress,
    postalCode: data.PostalCode,
    city: data.City,
  });
}

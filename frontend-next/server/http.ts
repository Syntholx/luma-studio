export function accountsEnabled() {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.Accounts__Enabled?.toLowerCase() === "true"
  );
}
export function problem(
  status: number,
  code: string,
  title: string,
  errors?: Record<string, string[]>,
) {
  return Response.json(
    { status, code, title, errors },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}
class BodyError extends Error {
  constructor(readonly status: number) {
    super("Invalid request.");
  }
}
export async function readBody(req: Request) {
  if (
    !req.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .match(/^application\/json$/i)
  )
    return {};
  const reader = req.body?.getReader();
  if (!reader) return {};
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      await reader.cancel();
      throw new BodyError(413);
    }
    chunks.push(value);
  }
  if (!size) return {};
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (data === null || typeof data !== "object") throw new Error();
    return data;
  } catch {
    throw new BodyError(400);
  }
}
type Bucket = { count: number; until: number };
const shared = globalThis as typeof globalThis & {
  lumaLimits?: Map<string, Bucket>;
};
const limits = (shared.lumaLimits ??= new Map());
export function endpoint(
  handler: (req: Request) => Promise<Response>,
  options: { account?: boolean; limit?: "auth" | "orders" } = {},
) {
  return async (req: Request) => {
    if (options.account && !accountsEnabled())
      return new Response(null, { status: 404 });
    try {
      if (options.limit) {
        // Caddy replaces this header on the private application network.
        const ip =
          process.env.LUMA_BEHIND_PROXY === "true"
            ? req.headers.get("x-luma-client-ip")
            : "local";
        const key = options.limit + ":" + ip;
        const now = Date.now();
        for (const [k, b] of limits) if (b.until <= now) limits.delete(k);
        const bucket = limits.get(key) ?? { count: 0, until: now + 60000 };
        limits.set(key, bucket);
        if (++bucket.count > 5) {
          const res = problem(
            429,
            "rate_limited",
            "Too many attempts. Try again later.",
          );
          res.headers.set(
            "Retry-After",
            String(Math.ceil((bucket.until - now) / 1000)),
          );
          return res;
        }
      }
      const res = await handler(req);
      res.headers.set("Cache-Control", "no-store");
      return res;
    } catch (e) {
      if (e instanceof BodyError)
        return problem(e.status, "invalid_request", "Invalid request.");
      console.error(
        "API request failed",
        e instanceof Error ? e.name : "Unknown error",
      );
      return problem(500, "server_error", "Server error.");
    }
  };
}

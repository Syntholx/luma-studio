import type { RequestHandler, Response } from "express";

export function problem(
  res: Response,
  status: number,
  code: string,
  title: string,
  errors?: Record<string, string[]>,
) {
  return res
    .status(status)
    .type("application/problem+json")
    .json({ status, code, title, errors });
}

export function limitAttempts(): RequestHandler {
  const limits = new Map<string, { count: number; until: number }>();
  setInterval(() => {
    for (const [ip, entry] of limits)
      if (entry.until <= Date.now()) limits.delete(ip);
  }, 60000).unref();
  return (req, res, next) => {
    const ip = req.ip ?? "unknown";
    let entry = limits.get(ip);
    if (!entry || entry.until <= Date.now()) {
      entry = { count: 0, until: Date.now() + 60000 };
      limits.set(ip, entry);
    }
    if (++entry.count > 5) {
      res.set(
        "Retry-After",
        String(Math.max(1, Math.ceil((entry.until - Date.now()) / 1000))),
      );
      problem(res, 429, "rate_limited", "Too many attempts. Try again later.");
      return;
    }
    next();
  };
}

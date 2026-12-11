import { endpoint } from "@/server/http";

export const GET = endpoint(
  async (req) => (await import("@/server/accounts")).getAddress(req),
  { account: true },
);
export const PUT = endpoint(
  async (req) => (await import("@/server/accounts")).saveAddress(req),
  { account: true },
);

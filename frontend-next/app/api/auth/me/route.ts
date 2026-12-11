import { endpoint } from "@/server/http";

export const GET = endpoint(
  async (req) => (await import("@/server/accounts")).getMe(req),
  { account: true },
);

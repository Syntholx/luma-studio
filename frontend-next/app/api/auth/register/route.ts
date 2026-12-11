import { endpoint } from "@/server/http";

export const POST = endpoint(
  async (req) => (await import("@/server/accounts")).register(req),
  { account: true, limit: "auth" },
);

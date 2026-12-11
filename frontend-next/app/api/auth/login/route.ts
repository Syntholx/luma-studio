import { endpoint } from "@/server/http";

export const POST = endpoint(
  async (req) => (await import("@/server/accounts")).login(req),
  { account: true, limit: "auth" },
);

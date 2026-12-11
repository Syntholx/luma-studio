import { endpoint } from "@/server/http";

export const GET = endpoint(
  async (req) => (await import("@/server/orders")).getOrders(req),
  { account: true },
);

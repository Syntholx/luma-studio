import { endpoint } from "@/server/http";

export const POST = endpoint(
  async (req) => (await import("@/server/orders")).placeOrder(req),
  { limit: "orders" },
);

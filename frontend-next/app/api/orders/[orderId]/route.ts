import { endpoint } from "@/server/http";

export async function GET(
  req: Request,
  ctx: RouteContext<"/api/orders/[orderId]">,
) {
  const { orderId } = await ctx.params;
  const handle = endpoint(
    async (request) =>
      (await import("@/server/orders")).getOrderDetails(request, orderId),
    { account: true },
  );
  return handle(req);
}

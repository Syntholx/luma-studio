import { endpoint } from "@/server/http";

export async function PATCH(
  req: Request,
  ctx: RouteContext<"/api/admin/orders/[orderId]/status">,
) {
  const { orderId } = await ctx.params;
  return endpoint(
    async (request) =>
      (await import("@/server/orderStatus")).changeOrderStatus(
        request,
        orderId,
      ),
    { account: true },
  )(req);
}

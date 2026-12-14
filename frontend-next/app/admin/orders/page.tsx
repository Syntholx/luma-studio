import { requireAdmin, getAdminOrders } from "@/server/admin.ts";
import { formatPrice } from "@/lib/format-price.ts";
import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";

export default async function OrdersPage() {
  await requireAdmin();
  const orders = getAdminOrders();
  return (
    <>
      <h1 className="text-3xl font-semibold">Orders</h1>
      <p className="mt-2 text-sm text-[#765341]">
        Total orders: {orders.length}
      </p>
      <OrdersTable orders={orders} />

    </>
  );
}

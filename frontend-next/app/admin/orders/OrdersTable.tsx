import { type OrderHistoryEntry } from "@/types/orders.ts";
import { formatPrice } from "@/lib/format-price.ts";

export type OrdersTableProps = {
  orders: OrderHistoryEntry[];
};

export function OrdersTable(props: OrdersTableProps) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-[#ded5cb] bg-white">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="bg-[#efe7dd]">
          <tr>
            <th
              scope="col"
              className="px-5 py-4 font-semibold whitespace-nowrap"
            >
              Order ID
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-semibold whitespace-nowrap"
            >
              Date
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-semibold whitespace-nowrap"
            >
              Items
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-semibold whitespace-nowrap text-right"
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {props.orders.map((order) => (
            <tr
              key={order.orderId}
              className="border-t border-[#ded5cb] transition-colors hover:bg-[#faf7f2]"
            >
              <td className="px-5 py-4 whitespace-nowrap">{order.orderId}</td>
              <td className="px-5 py-4 whitespace-nowrap">
                {new Date(order.createdAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="px-5 py-4 whitespace-nowrap">
                {order.items.reduce((sum, item) => sum + item.quantity, 0)}
              </td>
              <td className="px-5 py-4 whitespace-nowrap font-semibold text-right">
                {formatPrice(order.grandTotal)}
              </td>
            </tr>
          ))}
          {props.orders.length === 0 && (
            <tr>
              <td colSpan={4} className="px-5 py-8 text-center text-[#765341]">
                No active orders found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

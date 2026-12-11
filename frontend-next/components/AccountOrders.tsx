import { formatPrice } from "../lib/format-price";
import { getOrderHistory } from "../services/orders.ts";
import type { OrderHistoryEntry } from "../types/orders.ts";
import { useEffect } from "react";
import { useState } from "react";
export function AccountOrders() {
  const [orders, setOrders] = useState<OrderHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistoryOrder() {
      setError("");

      try {
        const history = await getOrderHistory();
        setOrders(history);
      } catch (error) {
        setError("Could not load your order history.");
      } finally {
        setIsLoading(false);
      }
    }
    void loadHistoryOrder();
  }, []);
  return (
    <section className="mt-8">
      <h2 className="mb-4 text-[22px] font-semibold">Order History</h2>
      {isLoading && <p role="status">Loading order history...</p>}
      {error && (
        <p role="alert" className="text-[#9f2929]">
          {error}
        </p>
      )}
      {orders.length === 0 && !error && !isLoading && (
        <p>You haven't placed any orders yet</p>
      )}
      <div className="grid gap-3">
        {orders.map((order) => (
          <article
            key={order.orderId}
            className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4"
          >
            <h3 className="wrap-anywhere text-base font-semibold">
              {order.orderId}
            </h3>
            <p className="text-sm text-[#6b6259]">
              {new Date(order.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
            <ul className="mt-4 grid gap-2">
              {order.items.map((item) => (
                <li key={item.variantId}>
                  <span>{item.name}</span>
                  <span className="block text-sm text-[#6b6259]">
                    Size {item.size} · Qty {item.quantity}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-[#ded5cb] pt-3">
              <span>Total</span>
              <span className="text-lg font-semibold">
                {formatPrice(order.grandTotal)}
              </span>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

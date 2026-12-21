import { formatPrice } from "../lib/format-price";
import { getOrderHistory } from "../services/orders.ts";
import type { OrderHistoryEntry } from "../types/orders.ts";
import { useEffect } from "react";
import { useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
export function AccountOrders() {
  const [orders, setOrders] = useState<OrderHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [printOrderId, setPrintOrderId] = useState<string | null>(null);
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
  function handlePrintOrder(orderId: string) {
    flushSync(() => setPrintOrderId(orderId));
    window.print();
  }
  return (
    <section className="mt-0">
      <h2 className="mb-4 text-xl font-semibold print:hidden">Order History</h2>
      <h3 className="hidden print:block mb-4 text-[22px] font-semibold">
        Order confirmation
      </h3>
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
            className={`min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4 ${printOrderId !== order.orderId ? "print:hidden" : ""}`}
          >
            <h3 className="wrap-anywhere text-base font-semibold">
              {order.orderNumber}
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
            <button
              type="button"
              onClick={() => handlePrintOrder(order.orderId)}
              className="mt-4 print:hidden inline-flex min-h-11 items-center justify-center rounded-lg border border-[#765341] px-4 text-sm font-semibold text-[#765341] hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]"
            >
              Print order
            </button>
            <Link
              className="mt-4 mb-2 print:hidden inline-flex min-h-11 items-center justify-center rounded-lg border border-[#765341] px-4 text-sm font-semibold text-[#765341] hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]"
              href={`/account/orders/${order.orderId}`}
            >
              View details
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

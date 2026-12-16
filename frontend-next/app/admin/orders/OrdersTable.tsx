"use client";
import { type OrderHistoryEntry } from "@/types/orders.ts";
import { formatPrice } from "@/lib/format-price.ts";
import { useState } from "react";
import { Search } from "lucide-react";
export type OrdersTableProps = {
  orders: OrderHistoryEntry[];
};

export function OrdersTable(props: OrdersTableProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchOrders, setSearchOrders] = useState("");
  const filteredOrders = props.orders.filter((order) => {
    return order.orderId.toLowerCase().includes(searchOrders.toLowerCase());
  });
  const resetFilters = () => {
    setSearchOrders("");
  };
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={searchOpen}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#765341] px-4 text-sm font-semibold text-white hover:bg-[#5f4234]"
          onClick={() => {
            setSearchOpen((open) => !open);
            if (searchOpen) {
              resetFilters();
            }
          }}
        >
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
          {searchOpen ? "Close" : "Search"}
        </button>

        {searchOpen && (
          <input
            className="min-h-11 w-full rounded-lg border border-[#ded5cb] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#765341] sm:max-w-[320px]"
            type="search"
            placeholder="Search orders..."
            aria-label="Search orders"
            value={searchOrders}
            onChange={(event) => setSearchOrders(event.target.value)}
          ></input>
        )}
        {searchOrders && (
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-11 rounded-lg border border-[#ded5cb] bg-white px-4 text-sm font-medium text-[#765341] hover:bg-[#efe7dd]"
          >
            Clear
          </button>
        )}
      </div>
      {searchOrders !== "" && searchOpen && (
        <p className="mt-2 text-sm text-[#765341]">
          Orders found: {filteredOrders.length}{" "}
        </p>
      )}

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
            {filteredOrders.map((order) => (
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
                <td
                  colSpan={4}
                  className="px-5 py-8 text-center text-[#765341]"
                >
                  No active orders found
                </td>
              </tr>
            )}
            {props.orders.length > 0 && filteredOrders.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-5 py-8 text-center text-[#765341]"
                >
                  No matching orders found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

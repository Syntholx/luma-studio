"use client";
import { type OrderHistoryEntry } from "@/types/orders.ts";
import { formatPrice } from "@/lib/format-price.ts";
import { useState } from "react";
import { Search } from "lucide-react";
import { Pagination } from "@/app/admin/Pagination.tsx";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export type OrdersTableProps = {
  orders: OrderHistoryEntry[];
};
export function OrdersTable(props: OrdersTableProps) {
  const itemsPerPage = 10;
  const searchParams = useSearchParams();
  const searchOrders = searchParams.get("search") ?? "";
  const [searchOpen, setSearchOpen] = useState(searchOrders !== "");
  const sortOption = searchParams.get("sort") ?? "date-desc";
  const requestedPage = Number(searchParams.get("page") ?? "1");
  const filteredOrders = props.orders.filter((order) => {
    return order.orderNumber.toLowerCase().includes(searchOrders.toLowerCase());
  });
  const resetFilters = () => {
    updateQueryParam("search", "");
  };

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortOption === "total-asc") {
      return a.grandTotal - b.grandTotal;
    }
    if (sortOption === "total-desc") {
      return b.grandTotal - a.grandTotal;
    }
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    if (sortOption === "date-asc") {
      return dateA - dateB;
    }
    if (sortOption === "date-desc") {
      return dateB - dateA;
    }
    return 0;
  });
  const totalPages = Math.ceil(sortedOrders.length / itemsPerPage);
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, Math.max(1, totalPages))
      : 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedOrders = sortedOrders.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  function updateQueryParam(name: "search" | "sort" | "page", value: string) {
    const params = new URLSearchParams(window.location.search);

    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }
    if (name !== "page") {
      params.delete("page");
    }
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (query ? `?${query}` : ""),
    );
  }
  const query = searchParams.toString();

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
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
              onChange={(event) => {
                updateQueryParam("search", event.target.value);
              }}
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

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label
            htmlFor="sort-by"
            className="text-sm font-medium text-[#765341] whitespace-nowrap"
          >
            Sort by
          </label>
          <select
            id="sort-by"
            name="sort-by"
            value={sortOption}
            className="min-h-11 w-full rounded-lg border border-[#ded5cb] bg-white px-3 text-sm text-[#29241f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] sm:w-auto"
            onChange={(event) => {
              updateQueryParam("sort", event.target.value);
            }}
          >
            <option value="total-desc">Highest total</option>
            <option value="total-asc">Lowest total</option>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
          </select>
        </div>
      </div>
      {searchOrders !== "" && searchOpen && (
        <p className="mt-2 text-sm text-[#765341]">
          Orders found: {filteredOrders.length}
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
                Order Number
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
            {paginatedOrders.map((order) => (
              <tr
                key={order.orderId}
                className="border-t border-[#ded5cb] transition-colors hover:bg-[#faf7f2]"
              >
                <td className="px-5 py-4 whitespace-nowrap">
                  <Link
                    href={`/admin/orders/${order.orderId}${query ? `?${query}` : ""}`}
                  >
                    {order.orderNumber}
                  </Link>
                </td>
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
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={(page: number) => updateQueryParam("page", String(page))}
        ariaLabel={"Orders pagination"}
      />
    </>
  );
}

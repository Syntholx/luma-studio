import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";
import { OrderHistoryEntry } from "@/types/orders.ts";
import { beforeEach, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";

beforeEach(() => {
  const { history, location } = window;
  const originalUrl = location.href;
  const originalState = history.state;
  const replace = history.replaceState.bind(history);
  replace(null, "", "/admin/orders");

  // Next notifies the router after replaceState. In jsdom we supply that signal.
  const spy = vi
    .spyOn(history, "replaceState")
    .mockImplementation((state, title, url) => {
      replace(state, title, url);
      window.dispatchEvent(new PopStateEvent("popstate", { state }));
    });

  return () => {
    spy.mockRestore();
    replace(originalState, "", originalUrl);
  };
});

function renderOrdersTable(orders: OrderHistoryEntry[]) {
  return render(<OrdersTable orders={orders} />, {
    wrapper: BrowserRouter,
  });
}

const ordersToSort: OrderHistoryEntry[] = [
  {
    orderId: "internal-id-001",
    orderNumber: "2026-000001",
    createdAt: "2026-12-15T12:00:00Z",
    currency: "EUR",
    grandTotal: 189,

    items: [
      {
        productId: 1,
        variantId: 202,
        name: "Aura Bracelet",
        size: "M",
        quantity: 2,
        unitPrice: 94.5,
        lineTotal: 189,
      },
    ],
  },
  {
    orderId: "internal-id-002",
    orderNumber: "2026-000002",
    createdAt: "2026-12-16T12:00:00Z",
    currency: "EUR",
    grandTotal: 94.5,
    items: [
      {
        productId: 1,
        variantId: 202,
        name: "Aura Bracelet",
        size: "M",
        quantity: 1,
        unitPrice: 94.5,
        lineTotal: 94.5,
      },
    ],
  },
  {
    orderId: "internal-id-103",
    orderNumber: "2026-000103",
    createdAt: "2026-12-17T12:00:00Z",
    currency: "EUR",
    grandTotal: 244,
    items: [
      {
        productId: 2,
        variantId: 201,
        name: "Sol Necklace",
        size: "One size",
        quantity: 2,
        unitPrice: 122,
        lineTotal: 244,
      },
    ],
  },
];

const orders: OrderHistoryEntry[] = [
  {
    orderId: "internal-id-001",
    orderNumber: "2026-000001",
    createdAt: "2026-12-13T12:00:00Z",
    currency: "EUR",
    grandTotal: 283.5,
    items: [
      {
        productId: 1,
        variantId: 202,
        name: "Aura Bracelet",
        size: "M",
        quantity: 3,
        unitPrice: 94.5,
        lineTotal: 283.5,
      },
    ],
  },
  {
    orderId: "internal-id-002",
    orderNumber: "DEMO-002-test",
    createdAt: "2026-12-13T12:00:00Z",
    currency: "EUR",
    grandTotal: 244,
    items: [
      {
        productId: 2,
        variantId: 201,
        name: "Sol Necklace",
        size: "One size",
        quantity: 2,
        unitPrice: 122,
        lineTotal: 244,
      },
    ],
  },
];
const ordersForPagination = Array.from({ length: 11 }, (_, index) => ({
  ...ordersToSort[0],
  orderId: `internal-id-${index + 1}`,
  orderNumber: `2026-${String(index + 1).padStart(6, "0")}`,
}));
test("restores search, sort and page from the URL before slicing orders", () => {
  window.history.replaceState(
    null,
    "",
    "/admin/orders?search=2026&sort=total-desc&page=2",
  );
  const matching = ordersForPagination.map((order, index) => ({
    ...order,
    grandTotal: 100 + index,
  }));
  renderOrdersTable([...matching, orders[1]]);

  expect(screen.getByRole("searchbox")).toHaveValue("2026");
  expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveValue(
    "total-desc",
  );
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("link", { name: "2026-000001" })).toBeInTheDocument();
});

test("links to the internal order ID with the current table parameters", async () => {
  const user = userEvent.setup();
  window.history.replaceState(
    null,
    "",
    "/admin/orders?search=2026&sort=date-asc",
  );
  renderOrdersTable(ordersForPagination);
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByRole("link", { name: "2026-000011" })).toHaveAttribute(
    "href",
    "/admin/orders/internal-id-11?search=2026&sort=date-asc&page=2",
  );
});

test.each([
  ["-3", 1],
  ["0", 1],
  ["abc", 1],
  ["1.5", 1],
  ["9999", 2],
] as const)("bounds page=%s to page %i", (requested, expected) => {
  window.history.replaceState(null, "", "/admin/orders?page=" + requested);
  renderOrdersTable(ordersForPagination);
  expect(screen.getByText(`Page ${expected} of 2`)).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(expected === 1 ? 11 : 2);
});

test("shows an empty state when there are no active orders", () => {
  const orders: OrderHistoryEntry[] = [];
  renderOrdersTable(orders);

  expect(screen.getByText("No active orders found")).toBeInTheDocument();
});

test("displays the total quantity of items in an order", () => {
  const orders: OrderHistoryEntry[] = [
    {
      orderId: "internal-id-001",
      orderNumber: "2026-000001",
      createdAt: "2026-12-13T12:00:00Z",
      currency: "EUR",
      grandTotal: 527.5,
      items: [
        {
          productId: 1,
          variantId: 202,
          name: "Aura Bracelet",
          size: "M",
          quantity: 3,
          unitPrice: 94.5,
          lineTotal: 283.5,
        },
        {
          productId: 2,
          variantId: 201,
          name: "Sol Necklace",
          size: "One size",
          quantity: 2,
          unitPrice: 122,
          lineTotal: 244,
        },
      ],
    },
  ];
  renderOrdersTable(orders);
  expect(screen.getByText("2026-000001")).toBeInTheDocument();
  expect(screen.queryByText("internal-id-001")).not.toBeInTheDocument();
  expect(screen.getByText("5")).toBeInTheDocument();
  expect(screen.getByText("€527.50")).toBeInTheDocument();
  expect(screen.queryByText("No active orders found")).not.toBeInTheDocument();
});
test("finds a legacy order number regardless of letter case", async () => {
  renderOrdersTable(orders);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("Orders found: 1")).toBeInTheDocument();
  expect(screen.queryByText("2026-000001")).not.toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
});

test("shows an empty search result when no orders match", async () => {
  renderOrdersTable(orders);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-005");
  expect(screen.getByText("Orders found: 0")).toBeInTheDocument();
  expect(screen.getByText("No matching orders found")).toBeInTheDocument();
  expect(screen.queryByText("No active orders found")).not.toBeInTheDocument();
  expect(screen.queryByText("2026-000001")).not.toBeInTheDocument();
  expect(screen.queryByText("DEMO-002-test")).not.toBeInTheDocument();
});
test("clears the search and restores all orders", async () => {
  renderOrdersTable(orders);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  expect(screen.queryByText("2026-000001")).not.toBeInTheDocument();
  const clearButton = screen.getByRole("button", { name: "Clear" });
  await user.click(clearButton);
  expect(searchOrders).toHaveValue("");
  expect(searchOrders).toBeInTheDocument();
  expect(screen.queryByText(/Orders found:/)).not.toBeInTheDocument();
  expect(screen.getByText("2026-000001")).toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
});

test("closes the search and resets the filter", async () => {
  renderOrdersTable(orders);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  expect(screen.queryByText("2026-000001")).not.toBeInTheDocument();
  const closeButton = screen.getByRole("button", { name: "Close" });
  await user.click(closeButton);
  expect(searchOrders).not.toBeInTheDocument();
  expect(screen.queryByText(/Orders found:/)).not.toBeInTheDocument();
  expect(screen.getByText("2026-000001")).toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  await user.click(searchButton);

  expect(screen.getByRole("searchbox", { name: "Search orders" })).toHaveValue(
    "",
  );
});
test("displays newest orders first by default", () => {
  renderOrdersTable(ordersToSort);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000103");
  expect(rows[2]).toHaveTextContent("2026-000002");
  expect(rows[3]).toHaveTextContent("2026-000001");
});

test("displays oldest orders first", async () => {
  renderOrdersTable(ordersToSort);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Oldest first",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000001");
  expect(rows[2]).toHaveTextContent("2026-000002");
  expect(rows[3]).toHaveTextContent("2026-000103");
});
test("displays highest total first", async () => {
  renderOrdersTable(ordersToSort);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000103");
  expect(rows[2]).toHaveTextContent("2026-000001");
  expect(rows[3]).toHaveTextContent("2026-000002");
});

test("displays lowest total first", async () => {
  renderOrdersTable(ordersToSort);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Lowest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000002");
  expect(rows[2]).toHaveTextContent("2026-000001");
  expect(rows[3]).toHaveTextContent("2026-000103");
});
test("keeps the search query when sorting filtered orders", async () => {
  renderOrdersTable(ordersToSort);
  const user = userEvent.setup();

  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "2026-0000");
  expect(screen.getByText("2026-000002")).toBeInTheDocument();
  expect(screen.getByText("2026-000001")).toBeInTheDocument();
  expect(screen.queryByText("2026-000103")).not.toBeInTheDocument();
  expect(screen.getByText("Orders found: 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000002");
  expect(rows[2]).toHaveTextContent("2026-000001");
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  expect(searchOrders).toHaveValue("2026-0000");
  expect(screen.queryByText("2026-000103")).not.toBeInTheDocument();
  expect(screen.getByText("Orders found: 2")).toBeInTheDocument();
  const newRows = screen.getAllByRole("row");
  expect(newRows[1]).toHaveTextContent("2026-000001");
  expect(newRows[2]).toHaveTextContent("2026-000002");
});

test("preserves the original order when totals are equal", async () => {
  const ordersWithEqualTotal = [
    { ...ordersToSort[0], grandTotal: 150 },
    { ...ordersToSort[1], grandTotal: 200 },
    { ...ordersToSort[2], grandTotal: 150 },
  ];
  renderOrdersTable(ordersWithEqualTotal);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("2026-000002");
  expect(rows[2]).toHaveTextContent("2026-000001");
  expect(rows[3]).toHaveTextContent("2026-000103");
});
test("pagination orders in admin panel", async () => {
  renderOrdersTable(ordersForPagination);
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Next" }));
  const newRows = screen.getAllByRole("row");
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  expect(newRows).toHaveLength(2);
  expect(screen.getByText("2026-000011")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const firstPageRows = screen.getAllByRole("row");
  expect(screen.queryByText("2026-000011")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  expect(firstPageRows).toHaveLength(11);
});
test("resets pagination when searching for an order", async () => {
  renderOrdersTable(ordersForPagination);
  const user = userEvent.setup();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "2026-000002");
  const newRows = screen.getAllByRole("row");
  expect(newRows).toHaveLength(2);
  expect(screen.getByText("2026-000002")).toBeInTheDocument();
  expect(screen.queryByText("2026-000011")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("navigation", { name: "Orders pagination" }),
  ).not.toBeInTheDocument();
});
test("resets pagination when sorting changes", async () => {
  renderOrdersTable(ordersForPagination);
  const user = userEvent.setup();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const newRows = screen.getAllByRole("row");
  expect(newRows).toHaveLength(2);
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const firstPageRows = screen.getAllByRole("row");
  expect(firstPageRows).toHaveLength(11);
});

test("resets pagination when clearing the order search", async () => {
  renderOrdersTable(ordersForPagination);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "2026-");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  expect(searchOrders).toHaveValue("");
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
});
test("resets pagination when closing the order search", async () => {
  renderOrdersTable(ordersForPagination);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "2026-");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(searchOrders).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Search" }));
  expect(screen.getByRole("searchbox", { name: "Search orders" })).toHaveValue(
    "",
  );
});
test("hides pagination when there are exactly ten orders", () => {
  const orders = ordersForPagination.slice(0, 10);
  renderOrdersTable(orders);
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(
    screen.queryByRole("navigation", { name: "Orders pagination" }),
  ).not.toBeInTheDocument();
});

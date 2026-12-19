import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";
import { OrderHistoryEntry } from "@/types/orders.ts";
import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const ordersToSort: OrderHistoryEntry[] = [
  {
    orderId: "DEMO-001",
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
    orderId: "DEMO-002",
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
    orderId: "DEMO-103",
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
    orderId: "DEMO-001-test",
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
    orderId: "DEMO-002-test",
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
  orderId: `ORDER-${index + 1}`,
}));
test("shows an empty state when there are no active orders", () => {
  const orders: OrderHistoryEntry[] = [];
  render(<OrdersTable orders={orders} />);

  expect(screen.getByText("No active orders found")).toBeInTheDocument();
});

test("displays the total quantity of items in an order", () => {
  const orders: OrderHistoryEntry[] = [
    {
      orderId: "DEMO-001-test",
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
  render(<OrdersTable orders={orders} />);
  expect(screen.getByText("DEMO-001-test")).toBeInTheDocument();
  expect(screen.getByText("5")).toBeInTheDocument();
  expect(screen.getByText("€527.50")).toBeInTheDocument();
  expect(screen.queryByText("No active orders found")).not.toBeInTheDocument();
});
test("display order when put in id for search", async () => {
  render(<OrdersTable orders={orders} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("Orders found: 1")).toBeInTheDocument();
  expect(screen.queryByText("DEMO-001-test")).not.toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
});

test("shows an empty search result when no orders match", async () => {
  render(<OrdersTable orders={orders} />);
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
  expect(screen.queryByText("DEMO-001-test")).not.toBeInTheDocument();
  expect(screen.queryByText("DEMO-002-test")).not.toBeInTheDocument();
});
test("clears the search and restores all orders", async () => {
  render(<OrdersTable orders={orders} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  expect(screen.queryByText("DEMO-001-test")).not.toBeInTheDocument();
  const clearButton = screen.getByRole("button", { name: "Clear" });
  await user.click(clearButton);
  expect(searchOrders).toHaveValue("");
  expect(searchOrders).toBeInTheDocument();
  expect(screen.queryByText(/Orders found:/)).not.toBeInTheDocument();
  expect(screen.getByText("DEMO-001-test")).toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
});

test("closes the search and resets the filter", async () => {
  render(<OrdersTable orders={orders} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-002");
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  expect(screen.queryByText("DEMO-001-test")).not.toBeInTheDocument();
  const closeButton = screen.getByRole("button", { name: "Close" });
  await user.click(closeButton);
  expect(searchOrders).not.toBeInTheDocument();
  expect(screen.queryByText(/Orders found:/)).not.toBeInTheDocument();
  expect(screen.getByText("DEMO-001-test")).toBeInTheDocument();
  expect(screen.getByText("DEMO-002-test")).toBeInTheDocument();
  await user.click(searchButton);

  expect(screen.getByRole("searchbox", { name: "Search orders" })).toHaveValue(
    "",
  );
});
test("displays newest orders first by default", () => {
  render(<OrdersTable orders={ordersToSort} />);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-103");
  expect(rows[2]).toHaveTextContent("DEMO-002");
  expect(rows[3]).toHaveTextContent("DEMO-001");
});

test("displays oldest orders first", async () => {
  render(<OrdersTable orders={ordersToSort} />);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Oldest first",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-001");
  expect(rows[2]).toHaveTextContent("DEMO-002");
  expect(rows[3]).toHaveTextContent("DEMO-103");
});
test("displays highest total first", async () => {
  render(<OrdersTable orders={ordersToSort} />);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-103");
  expect(rows[2]).toHaveTextContent("DEMO-001");
  expect(rows[3]).toHaveTextContent("DEMO-002");
});

test("displays lowest total first", async () => {
  render(<OrdersTable orders={ordersToSort} />);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Lowest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-002");
  expect(rows[2]).toHaveTextContent("DEMO-001");
  expect(rows[3]).toHaveTextContent("DEMO-103");
});
test("keeps the search query when sorting filtered orders", async () => {
  render(<OrdersTable orders={ordersToSort} />);
  const user = userEvent.setup();

  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "demo-00");
  expect(screen.getByText("DEMO-002")).toBeInTheDocument();
  expect(screen.getByText("DEMO-001")).toBeInTheDocument();
  expect(screen.queryByText("DEMO-103")).not.toBeInTheDocument();
  expect(screen.getByText("Orders found: 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-002");
  expect(rows[2]).toHaveTextContent("DEMO-001");
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  expect(searchOrders).toHaveValue("demo-00");
  expect(screen.queryByText("DEMO-103")).not.toBeInTheDocument();
  expect(screen.getByText("Orders found: 2")).toBeInTheDocument();
  const newRows = screen.getAllByRole("row");
  expect(newRows[1]).toHaveTextContent("DEMO-001");
  expect(newRows[2]).toHaveTextContent("DEMO-002");
});

test("preserves the original order when totals are equal", async () => {
  const ordersWithEqualTotal = [
    { ...ordersToSort[0], grandTotal: 150 },
    { ...ordersToSort[1], grandTotal: 200 },
    { ...ordersToSort[2], grandTotal: 150 },
  ];
  render(<OrdersTable orders={ordersWithEqualTotal} />);
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Highest total",
  );
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("DEMO-002");
  expect(rows[2]).toHaveTextContent("DEMO-001");
  expect(rows[3]).toHaveTextContent("DEMO-103");
});
test("pagination orders in admin panel", async () => {
  render(<OrdersTable orders={ordersForPagination} />);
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
  expect(screen.getByText("ORDER-11")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const firstPageRows = screen.getAllByRole("row");
  expect(screen.queryByText("ORDER-11")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  expect(firstPageRows).toHaveLength(11);
});
test("resets pagination when searching for an order", async () => {
  render(<OrdersTable orders={ordersForPagination} />);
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
  await user.type(searchOrders, "ORDER-2");
  const newRows = screen.getAllByRole("row");
  expect(newRows).toHaveLength(2);
  expect(screen.getByText("ORDER-2")).toBeInTheDocument();
  expect(screen.queryByText("ORDER-11")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("navigation", { name: "Orders pagination" }),
  ).not.toBeInTheDocument();
});
test("resets pagination when sorting changes", async () => {
  render(<OrdersTable orders={ordersForPagination} />);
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
  render(<OrdersTable orders={ordersForPagination} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "ORDER-");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  expect(searchOrders).toHaveValue("");
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
});
test("resets pagination when closing the order search", async () => {
  render(<OrdersTable orders={ordersForPagination} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchOrders = await screen.findByRole("searchbox", {
    name: "Search orders",
  });
  await user.type(searchOrders, "ORDER-");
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
  render(<OrdersTable orders={orders} />);
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(
    screen.queryByRole("navigation", { name: "Orders pagination" }),
  ).not.toBeInTheDocument();
});

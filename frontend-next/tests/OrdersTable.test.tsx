import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";
import { OrderHistoryEntry } from "@/types/orders.ts";
import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

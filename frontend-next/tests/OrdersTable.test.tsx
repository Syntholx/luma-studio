import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";
import { OrderHistoryEntry } from "@/types/orders.ts";
import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";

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

import { afterEach, expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { getOrderDetails } from "@/services/orders.ts";
import type { OrderConfirmation } from "@/types/orders.ts";
import { OrderDetails } from "@/components/OrderDetails.tsx";
import userEvent from "@testing-library/user-event";
import {
  OrderUnauthorizedError,
  OrderNotFoundError,
} from "@/services/orders.ts";

vi.mock("@/services/orders.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/orders.ts")>();

  return {
    ...actual,
    getOrderDetails: vi.fn(),
  };
});
afterEach(() => {
  vi.restoreAllMocks();
});
const order: OrderConfirmation = {
  orderId: "DEMO",
  orderNumber: "Demo-001",
  createdAt: "2026-12-20T14:30:00.000Z",
  currency: "EUR",
  expiresAt: "2026-12-21T14:30:00.000Z",
  totalQuantity: 1,
  totalPrice: 89.5,
  deliveryName: "Courier",
  deliveryMethodId: "courier",
  isDemo: true,
  pickupPoint: null,
  deliveryPrice: 14.99,
  grandTotal: 104.49,
  items: [
    {
      productId: 1,
      variantId: 204,
      name: "Aura Bracelet",
      size: "S",
      unitPrice: 89.5,
      quantity: 1,
      lineTotal: 89.5,
    },
  ],
};
test("renders order details", async () => {
  vi.mocked(getOrderDetails).mockResolvedValueOnce(order);
  render(<OrderDetails orderId="DEMO" />);
  expect(getOrderDetails).toHaveBeenCalledTimes(1);
  expect(getOrderDetails).toHaveBeenCalledWith("DEMO");
  expect(await screen.findByText("Demo-001")).toBeInTheDocument();
  expect(screen.getByText(/Aura Bracelet/)).toBeInTheDocument();
  expect(screen.getByText(/Size S/)).toBeInTheDocument();
  expect(screen.getByText(/Qty 1/)).toBeInTheDocument();
  expect(screen.getByText("Delivery (Courier)")).toBeInTheDocument();
  expect(screen.getByText("€14.99")).toBeInTheDocument();
  expect(screen.getByText("Total")).toBeInTheDocument();
  expect(screen.getByText("€104.49")).toBeInTheDocument();
  expect(screen.queryByText(/Pickup point:/)).not.toBeInTheDocument();
});
test("displays the pickup point for pickup orders", async () => {
  const pickupOrder: OrderConfirmation = {
    ...order,
    pickupPoint: "DEMO-002",
    deliveryName: "Pickup point",
    deliveryMethodId: "pickup",
    deliveryPrice: 9.99,
    grandTotal: 99.49,
    orderId: "ORDER-002",
  };
  vi.mocked(getOrderDetails).mockResolvedValueOnce(pickupOrder);
  render(<OrderDetails orderId="ORDER-002" />);
  expect(getOrderDetails).toHaveBeenCalledTimes(1);
  expect(getOrderDetails).toHaveBeenCalledWith("ORDER-002");
  expect(await screen.findByText("Pickup point: DEMO-002")).toBeInTheDocument();
  expect(screen.getByText("Delivery (Pickup point)")).toBeInTheDocument();
  expect(screen.getByText("€9.99")).toBeInTheDocument();
  expect(screen.getByText("Total")).toBeInTheDocument();
  expect(screen.getByText("€99.49")).toBeInTheDocument();
});
test("displays a sign-in message when the user is unauthorized", async () => {
  vi.mocked(getOrderDetails).mockRejectedValueOnce(
    new OrderUnauthorizedError("Please sign in to view this order"),
  );
  render(<OrderDetails orderId="ERROR 401" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Please sign in to view this order",
  );
  expect(
    screen.queryByRole("button", { name: "Print order" }),
  ).not.toBeInTheDocument();
});

test("displays an error message when the order is not found", async () => {
  vi.mocked(getOrderDetails).mockRejectedValueOnce(
    new OrderNotFoundError("Order not found or no longer available."),
  );
  render(<OrderDetails orderId={"ERROR 404"} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Order not found or no longer available.",
  );
  expect(
    screen.queryByRole("button", { name: "Print order" }),
  ).not.toBeInTheDocument();
});
test("displays an error message when the network request fails", async () => {
  vi.mocked(getOrderDetails).mockRejectedValueOnce(new Error("Network error"));
  render(<OrderDetails orderId={"ERROR"} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load order details. Try again later.",
  );
  expect(
    screen.queryByRole("button", { name: "Print order" }),
  ).not.toBeInTheDocument();
});
test("shows a loading message when the order is loading", async () => {
  let finishRequest!: (order: OrderConfirmation) => void;

  const pendingOrder = new Promise<OrderConfirmation>((resolve) => {
    finishRequest = resolve;
  });
  vi.mocked(getOrderDetails).mockReturnValueOnce(pendingOrder);
  render(<OrderDetails orderId={order.orderId} />);
  expect(screen.getByText("Loading order details...")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Print order" }),
  ).not.toBeInTheDocument();
  expect(getOrderDetails).toHaveBeenCalledWith("DEMO");
  finishRequest(order);
  expect(await screen.findByText("Demo-001")).toBeInTheDocument();
  expect(
    screen.queryByText("Loading order details..."),
  ).not.toBeInTheDocument();
});
test("prints the order when the print button is clicked", async () => {
  vi.mocked(getOrderDetails).mockResolvedValueOnce(order);
  const user = userEvent.setup();
  const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
  render(<OrderDetails orderId={"DEMO"} />);
  expect(
    await screen.findByRole("button", { name: "Print order" }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Print order" }));
  expect(printSpy).toHaveBeenCalledTimes(1);
});

import { afterEach, expect, test, vi } from "vitest";
import {
  createOrder,
  isOrderConfirmation,
  getOrderHistory,
} from "../services/orders";
import type { OrderConfirmation, OrderRequest } from "../types/orders";

afterEach(() => {
  vi.unstubAllGlobals();
});

const confirmation: OrderConfirmation = {
  isDemo: true,
  currency: "EUR",
  deliveryMethodId: "pickup",
  pickupPoint: "Demo001",
  createdAt: "2026-11-17T19:00:00Z",
  expiresAt: "2026-11-18T19:00:00Z",
  orderId: "internal-id-001",
  orderNumber: "2026-000001",
  deliveryName: "pickup",
  totalQuantity: 3,
  totalPrice: 283.5,
  deliveryPrice: 0,
  grandTotal: 283.5,
  items: [
    {
      productId: 1,
      variantId: 202,
      quantity: 3,
      name: "Aura Bracelet",
      size: "M",
      unitPrice: 94.5,
      lineTotal: 283.5,
    },
  ],
};

test("accepts a valid confirmation with free shipping", () => {
  expect(isOrderConfirmation(confirmation)).toBe(true);
});

test.each([undefined, 123, "   "])(
  "rejects a confirmation with an invalid order number (%s)",
  (orderNumber) => {
    expect(isOrderConfirmation({ ...confirmation, orderNumber })).toBe(false);
  },
);

test("rejects a line quantity of zero", () => {
  const confirmation: OrderConfirmation = {
    isDemo: true,
    currency: "EUR",
    deliveryMethodId: "pickup",
    pickupPoint: "Demo001",
    createdAt: "2026-11-17T19:00:00Z",
    expiresAt: "2026-11-18T19:00:00Z",
    orderId: "internal-id-001",
    orderNumber: "2026-000001",
    deliveryName: "pickup",
    totalQuantity: 3,
    totalPrice: 283.5,
    deliveryPrice: 0,
    grandTotal: 283.5,
    items: [
      {
        productId: 1,
        variantId: 202,
        quantity: 0,
        name: "Aura Bracelet",
        size: "M",
        unitPrice: 94.5,
        lineTotal: 283.5,
      },
    ],
  };
  expect(isOrderConfirmation(confirmation)).toBe(false);
});

test("rejects an invalid confirmation date", () => {
  const confirmation: OrderConfirmation = {
    isDemo: true,
    currency: "EUR",
    deliveryMethodId: "pickup",
    pickupPoint: "Demo001",
    createdAt: "nie-poprawna-data",
    expiresAt: "2026-11-18T19:00:00Z",
    orderId: "internal-id-001",
    orderNumber: "2026-000001",
    deliveryName: "pickup",
    totalQuantity: 3,
    totalPrice: 283.5,
    deliveryPrice: 0,
    grandTotal: 283.5,
    items: [
      {
        productId: 1,
        variantId: 202,
        quantity: 3,
        name: "Aura Bracelet",
        size: "M",
        unitPrice: 94.5,
        lineTotal: 283.5,
      },
    ],
  };
  expect(isOrderConfirmation(confirmation)).toBe(false);
});

test("sends the supplied key and returns the HTTP 201 confirmation", async () => {
  const order: OrderRequest = {
    customerName: "Demo",
    email: "demo@example.test",
    deliveryMethodId: "pickup",
    pickupPoint: "Demo001",
    items: [{ variantId: 202, quantity: 3 }],
  };
  const idempotencyKey = "123e4567-e89b-42d3-a456-426614174000";
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify(confirmation), { status: 201 }),
    );
  vi.stubGlobal("fetch", fetchMock);

  const result = await createOrder(order, idempotencyKey);

  expect(result).toEqual(confirmation);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith("/api/orders", {
    method: "POST",
    body: JSON.stringify(order),
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
  });
});

test("rejects HTTP 409 when placing an order", async () => {
  const order: OrderRequest = {
    customerName: "Demo",
    email: "demo@example.test",
    deliveryMethodId: "pickup",
    pickupPoint: "Demo001",
    items: [{ variantId: 201, quantity: 1 }],
  };
  const idempotencyKey = "123e4567-e89b-42d3-a456-426614174000";
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify(confirmation), { status: 409 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  await expect(createOrder(order, idempotencyKey)).rejects.toThrow();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("returns an empty order history for HTTP 200", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  await expect(getOrderHistory()).resolves.toEqual([]);
});
test("returns error when don't retrieve order history, for HTTP 401", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify([]), { status: 401 }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(getOrderHistory()).rejects.toThrow(
    "Failed to retrieve order history.",
  );
});
test("rejects HTTP 200 when an order history entry is invalid", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify([{}]), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(getOrderHistory()).rejects.toThrow("Invalid order history.");
});
test("returns order history with purchased items", async () => {
  const history = [
    {
      orderId: "internal-id-001",
      orderNumber: "2026-000001",
      createdAt: "2026-11-17T19:00:00Z",
      currency: "EUR",
      grandTotal: 283.5,
      items: confirmation.items,
    },
  ];
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(history), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(getOrderHistory()).resolves.toEqual(history);
});

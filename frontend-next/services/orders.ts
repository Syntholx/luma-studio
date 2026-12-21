import type {
  OrderHistoryEntry,
  OrderLine,
  OrderRequest,
} from "../types/orders";
import type { OrderConfirmation } from "../types/orders";
import type { AdminOrderConfirmation } from "../types/orders";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOrderLine(value: unknown): value is OrderLine {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.productId === "number" &&
    Number.isInteger(value.productId) &&
    value.productId > 0 &&
    typeof value.variantId === "number" &&
    Number.isInteger(value.variantId) &&
    value.variantId > 0 &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= 10 &&
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    typeof value.size === "string" &&
    value.size.trim().length > 0 &&
    typeof value.unitPrice === "number" &&
    Number.isFinite(value.unitPrice) &&
    value.unitPrice >= 0 &&
    typeof value.lineTotal === "number" &&
    Number.isFinite(value.lineTotal) &&
    value.lineTotal >= 0
  );
}

export function isOrderConfirmation(
  value: unknown,
): value is OrderConfirmation {
  if (!isRecord(value)) {
    return false;
  }
  return (
    value.isDemo === true &&
    value.currency === "EUR" &&
    (value.deliveryMethodId === "pickup" ||
      value.deliveryMethodId === "courier") &&
    (typeof value.pickupPoint === "string" || value.pickupPoint === null) &&
    typeof value.orderId === "string" &&
    value.orderId.trim().length > 0 &&
    typeof value.deliveryName === "string" &&
    value.deliveryName.trim().length > 0 &&
    typeof value.totalQuantity === "number" &&
    Number.isInteger(value.totalQuantity) &&
    value.totalQuantity > 0 &&
    typeof value.totalPrice === "number" &&
    Number.isFinite(value.totalPrice) &&
    value.totalPrice >= 0 &&
    typeof value.deliveryPrice === "number" &&
    Number.isFinite(value.deliveryPrice) &&
    value.deliveryPrice >= 0 &&
    typeof value.grandTotal === "number" &&
    Number.isFinite(value.grandTotal) &&
    value.grandTotal >= 0 &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    typeof value.expiresAt === "string" &&
    Number.isFinite(Date.parse(value.expiresAt)) &&
    Array.isArray(value.items) &&
    value.items.length >= 1 &&
    value.items.length <= 20 &&
    value.items.every(isOrderLine) &&
    typeof value.orderNumber === "string" &&
    value.orderNumber.trim().length > 0
  );
}

export function isAdminOrderConfirmation(
  value: unknown,
): value is AdminOrderConfirmation {
  if (!isOrderConfirmation(value)) {
    return false;
  }
  return "isGuest" in value && typeof value.isGuest === "boolean";
}

export async function createOrder(
  order: OrderRequest,
  idempotencyKey: string,
): Promise<OrderConfirmation> {
  const orderResponse = await fetch("/api/orders", {
    method: "POST",
    body: JSON.stringify(order),
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
  });
  if (orderResponse.status === 201 || orderResponse.status === 200) {
    const data: unknown = await orderResponse.json();
    if (!isOrderConfirmation(data)) {
      throw new Error("Invalid order confirmation.");
    }
    return data;
  }
  if (orderResponse.status === 400) {
    const data: unknown = await orderResponse.json();
    if (isRecord(data) && data.code === "validation_failed") {
      if (isRecord(data.errors)) {
        const emailErrors = data.errors.email;

        if (Array.isArray(emailErrors)) {
          const message = emailErrors[0];

          if (typeof message === "string") {
            throw new OrderEmailValidationError(message);
          }
        }
      }
    }
  }
  if (orderResponse.status === 503) {
    throw new CheckoutUnavailableError("Checkout is currently unavailable");
  }
  throw new Error("Could not place your order");
}

export class CheckoutUnavailableError extends Error {}

export class OrderEmailValidationError extends Error {}

export function isOrderHistoryEntry(
  value: unknown,
): value is OrderHistoryEntry {
  if (!isRecord(value)) return false;

  return (
    typeof value.createdAt === "string" &&
    typeof value.orderId === "string" &&
    value.orderId.trim().length > 0 &&
    typeof value.currency === "string" &&
    value.currency === "EUR" &&
    typeof value.grandTotal === "number" &&
    value.grandTotal >= 0 &&
    Number.isFinite(value.grandTotal) &&
    Array.isArray(value.items) &&
    value.items.length >= 1 &&
    value.items.length <= 20 &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    value.items.every(isOrderLine) &&
    typeof value.orderNumber === "string" &&
    value.orderNumber.trim().length > 0
  );
}
export async function getOrderHistory(): Promise<OrderHistoryEntry[]> {
  const response = await fetch("/api/account/orders");
  if (response.status !== 200) {
    throw new Error("Failed to retrieve order history.");
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every(isOrderHistoryEntry)) {
    throw new Error("Invalid order history.");
  }
  return data;
}
export async function getOrderDetails(
  orderId: string,
): Promise<OrderConfirmation> {
  const response = await fetch(`/api/orders/${orderId}`);
  if (response.status === 401) {
    throw new OrderUnauthorizedError("Please sign in to view this order");
  }
  if (response.status === 404) {
    throw new OrderNotFoundError("Order not found or no longer available.");
  }
  if (response.status !== 200) {
    throw new Error("Failed to retrieve order details. Try again later.");
  }
  const data: unknown = await response.json();
  if (!isOrderConfirmation(data)) {
    throw new Error("Invalid order details.");
  }

  return data;
}
export class OrderUnauthorizedError extends Error {}
export class OrderNotFoundError extends Error {}

export async function getAdminOrderDetails(
  orderId: string,
): Promise<AdminOrderConfirmation> {
  const adminOrder = await getOrderDetails(orderId);
  if (!isAdminOrderConfirmation(adminOrder)) {
    throw new Error("Could not get order details for admin panel");
  }
  return adminOrder;
}

"use client";
import { useState, useEffect } from "react";
import { OrderConfirmation } from "@/types/orders.ts";
import { formatPrice } from "@/lib/format-price.ts";
import {
  getOrderDetails,
  OrderNotFoundError,
  OrderUnauthorizedError,
} from "@/services/orders.ts";

export function OrderDetails(props: { orderId: string }) {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<OrderConfirmation | null>(null);
  useEffect(() => {
    async function loadOrderDetails() {
      setErrorMessage("");
      setLoading(true);
      setOrder(null);
      try {
        const orderDetails = await getOrderDetails(props.orderId);
        setOrder(orderDetails);
      } catch (error) {
        if (error instanceof OrderUnauthorizedError) {
          setErrorMessage(error.message);
        } else if (error instanceof OrderNotFoundError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("Could not load order details. Try again later.");
        }
      } finally {
        setLoading(false);
      }
    }
    loadOrderDetails();
  }, [props.orderId]);

  if (loading) {
    return <p>Loading order details...</p>;
  }
  if (errorMessage) {
    return <p role="alert">{errorMessage}</p>;
  }
  if (!order) return null;

  return (
    <section>
      <p className="mt-4 font-semibold">{order.orderNumber}</p>
      <p className="text-sm text-[#6b6259]">
        {new Date(order.createdAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
      <ul className="mt-6 grid gap-4">
        {order.items.map((details) => {
          return (
            <li
              key={details.variantId}
              className="flex items-start justify-between gap-3 text-sm text-[#6b6259]"
            >
              <p>
                {details.name} · Size {details.size}
              </p>
              <p>
                Qty {details.quantity} · {formatPrice(details.unitPrice)} each ·{" "}
                {formatPrice(details.lineTotal)}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex items-center justify-between gap-3 border-t border-[#ded5cb] pt-3">
        <span>Subtotal</span>
        <span>{formatPrice(order.totalPrice)} </span>
      </p>
      <p className="mt-2 flex items-center justify-between gap-3">
        <span>Delivery ({order.deliveryName})</span>
        <span>{formatPrice(order.deliveryPrice)}</span>
      </p>
      <p className="mt-4 flex items-center justify-between gap-3 border-t border-[#ded5cb] pt-3 text-lg font-semibold">
        <span> Total</span>
        <span>{formatPrice(order.grandTotal)}</span>
      </p>

      {order.pickupPoint && <p>Pickup point: {order.pickupPoint}</p>}
    </section>
  );
}

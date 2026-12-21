import { type OrderConfirmation } from "@/types/orders.ts";
import { useState, useEffect } from "react";
import {
  OrderNotFoundError,
  OrderUnauthorizedError,
} from "@/services/orders.ts";

export function useOrderDetails<TOrder extends OrderConfirmation>(
  orderId: string,
  fetchOrder: (orderId: string) => Promise<TOrder>,
) {
  const [order, setOrder] = useState<TOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    async function loadOrderDetails() {
      setError("");
      setLoading(true);
      setOrder(null);
      try {
        const orderDetails = await fetchOrder(orderId);
        setOrder(orderDetails);
      } catch (error) {
        if (error instanceof OrderUnauthorizedError) {
          setError(error.message);
        } else if (error instanceof OrderNotFoundError) {
          setError(error.message);
        } else {
          setError("Could not load order details. Try again later.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadOrderDetails();
  }, [orderId, fetchOrder]);
  return { order, error, loading };
}

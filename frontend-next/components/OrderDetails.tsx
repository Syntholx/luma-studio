"use client";
import { getOrderDetails } from "@/services/orders.ts";
import OrderSummary from "@/components/OrderSummary.tsx";
import { useOrderDetails } from "@/hooks/useOrderDetails.ts";

export function OrderDetails(props: { orderId: string }) {
  const { order, loading, error } = useOrderDetails(
    props.orderId,
    getOrderDetails,
  );
  if (loading) {
    return <p>Loading order details...</p>;
  }
  if (error) {
    return <p role="alert">{error}</p>;
  }
  if (!order) return null;
  return <OrderSummary order={order} />;
}

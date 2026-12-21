"use client";
import { useOrderDetails } from "@/hooks/useOrderDetails.ts";
import { getAdminOrderDetails } from "@/services/orders.ts";
import OrderSummary from "@/components/OrderSummary.tsx";

export default function AdminOrderDetails(props: { orderId: string }) {
  const { order, loading, error } = useOrderDetails(
    props.orderId,
    getAdminOrderDetails,
  );
  if (loading) {
    return <p>Loading...</p>;
  }
  if (error) {
    return <p role="alert">{error}</p>;
  }
  if (!order) return null;

  return (
    <>
      <p>{order.isGuest ? "Guest order" : "Registered customer"}</p>
      <OrderSummary order={order} />
    </>
  );
}

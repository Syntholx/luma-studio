"use client";
import { useOrderDetails } from "@/hooks/useOrderDetails.ts";
import { getAdminOrderDetails } from "@/services/orders.ts";
import OrderSummary from "@/components/OrderSummary.tsx";
import { UserRoundCheck, UserRound } from "lucide-react";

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
      <p
        className={`inline-flex items-center gap-2 text-sm border-1 px-3 py-1 mt-2 font-medium rounded-full  ${
          order.isGuest
            ? "bg-[#efe7dd] text-[#765341] border-[#ded5cb]"
            : "bg-[#e8f3eb] text-[#28613d] border-[#c6dfcb]"
        }`}
      >
        {order.isGuest ? (
          <UserRound size={16} strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <UserRoundCheck size={16} strokeWidth={1.5} aria-hidden="true" />
        )}
        {order.isGuest ? "Guest order" : "Registered customer"}
      </p>
      <OrderSummary order={order} />
    </>
  );
}

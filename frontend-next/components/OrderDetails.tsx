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

  return (
    <>
      <OrderSummary order={order} />
      <button
        type="button"
        onClick={() => window.print()}
        className="mt-4 print:hidden inline-flex min-h-11 items-center justify-center rounded-lg border border-[#765341] px-4 text-sm font-semibold text-[#765341] hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]"
      >
        Print order
      </button>
    </>
  );
}

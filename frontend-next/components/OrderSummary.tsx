import { type OrderConfirmation } from "@/types/orders.ts";
import { formatPrice } from "@/lib/format-price.ts";

export default function OrderSummary(props: { order: OrderConfirmation }) {
  return (
    <section>
      <p className="mt-4 font-semibold">{props.order.orderNumber}</p>
      <p className="text-sm text-[#6b6259]">
        {new Date(props.order.createdAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
      <ul className="mt-6 grid gap-4">
        {props.order.items.map((details) => {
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
        <span>{formatPrice(props.order.totalPrice)} </span>
      </p>
      <p className="mt-2 flex items-center justify-between gap-3">
        <span>Delivery ({props.order.deliveryName})</span>
        <span>{formatPrice(props.order.deliveryPrice)}</span>
      </p>
      <p className="mt-4 flex items-center justify-between gap-3 border-t border-[#ded5cb] pt-3 text-lg font-semibold">
        <span> Total</span>
        <span>{formatPrice(props.order.grandTotal)}</span>
      </p>

      {props.order.pickupPoint && (
        <p>Pickup point: {props.order.pickupPoint}</p>
      )}
    </section>
  );
}

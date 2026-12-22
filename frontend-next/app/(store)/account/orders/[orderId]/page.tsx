import { OrderDetails } from "@/components/OrderDetails.tsx";
import Link from "next/link";
export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <section>
      <h1 className="text-2xl font-semibold">Order details</h1>
      <OrderDetails orderId={orderId} />
      <Link
        href="/account/orders"
        className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-[#765341] underline underline-offset-4 hover:text-[#4f382d] print:hidden"
      >
        ← Back to orders
      </Link>
    </section>
  );
}

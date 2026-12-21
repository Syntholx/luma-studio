import { requireAdmin } from "@/server/admin.ts";
import AdminOrderDetails from "@/app/admin/orders/[orderId]/AdminOrderDetails.tsx";
import Link from "next/link";
export default async function AdminOrderDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { orderId } = await params;

  const query = await searchParams;
  const backParams = new URLSearchParams();
  for (const key of ["search", "sort", "page"]) {
    const value = query[key];
    if (typeof value === "string") {
      backParams.set(key, value);
    }
  }
  const queryString = backParams.toString();
  return (
    <>
      <h1 className="text-2xl font-semibold">Order details</h1>
      <AdminOrderDetails orderId={orderId} />

      <Link href={`/admin/orders${queryString ? `?${queryString}` : ""}`}>
        ← Back to orders
      </Link>
    </>
  );
}

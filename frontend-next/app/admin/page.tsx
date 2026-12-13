import { getAdminSummary, requireAdmin } from "@/server/admin.ts";
import { formatPrice } from "@/lib/format-price.ts";
import { StatCard } from "@/app/admin/StatCard.tsx";

export default async function AdminPage() {
  await requireAdmin();
  const summary = getAdminSummary();
  return (
    <section>
      <h1 className="text-3xl font-semibold">Admin dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
        <StatCard title="Active orders" value={summary.activeOrderCount} />
        <StatCard
          title="Registered accounts"
          value={summary.registeredAccountCount}
        />
        <StatCard title="Products" value={summary.productCount} />
        <StatCard
          title="Total order value"
          value={formatPrice(summary.totalOrderValue)}
        />
      </div>
    </section>
  );
}

import Link from "next/link";
import AdminNav from "./AdminNav";
import { requireAdmin } from "@/server/admin.ts";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-[#ded5cb] bg-white px-6 py-5">
        Luma Studio | Administrator Panel
        <Link href="/">Back to store</Link>
      </header>
      <div
        className="grid grid-cols-1 lg:grid-cols-[240px_1fr]
mx-auto max-w-[1440px] gap-6 px-6 py-8"
      >
        <aside className="h-fit rounded-xl border border-[#ded5cb] bg-white p-3">
          <AdminNav />
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </>
  );
}

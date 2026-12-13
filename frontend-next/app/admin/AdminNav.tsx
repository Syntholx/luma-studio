"use client";
import Link from "next/link";
import { LayoutDashboard, Package, Users } from "lucide-react";
import { usePathname } from "next/navigation";
export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      <Link
        href="/admin"
        aria-current={pathname === "/admin" ? "page" : undefined}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]
aria-[current=page]:bg-[#efe7dd] gap-2"
      >
        <LayoutDashboard size={20} strokeWidth={1.75} aria-hidden="true" />
        Dashboard
      </Link>
      <Link
        href="/admin/orders"
        aria-current={pathname === "/admin/orders" ? "page" : undefined}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] aria-[current=page]:bg-[#efe7dd] gap-2"
      >
        <Package size={20} strokeWidth={1.75} aria-hidden="true" />
        Orders
      </Link>
      <Link
        href="/admin/users"
        aria-current={pathname === "/admin/users" ? "page" : undefined}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] aria-[current=page]:bg-[#efe7dd] gap-2"
      >
        <Users size={20} strokeWidth={1.75} aria-hidden="true" />
        Users
      </Link>
    </nav>
  );
}

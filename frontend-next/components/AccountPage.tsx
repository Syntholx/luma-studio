import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MapPin, Package } from "lucide-react";

export function AccountPage(props: {
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isOrdersActive =
    pathname === "/account/orders" || pathname.startsWith("/account/orders/");
  return (
    <section className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center gap-4">
        <div className="grid size-[56px] shrink-0 place-items-center rounded-full bg-[#efe7dd] print:hidden">
          <img src="/images/icons/user.svg" alt="" className="size-7" />
        </div>
        <h1 className="text-[28px] font-semibold print:hidden">My Account</h1>
      </div>
      <p className="mt-[24px] print:hidden">Email address:</p>
      <p className="font-[600] print:hidden">{props.email}</p>
      <div className="mt-6 grid grid-cols-1 items-start gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
        <nav
          className="flex flex-col gap-1 rounded-xl border border-[#ded5cb] print:hidden bg-white p-2
"
        >
          <Link
            href="/account"
            aria-current={pathname === "/account" ? "page" : undefined}
            className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd]  gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] ${pathname === "/account" ? "bg-[#efe7dd]" : ""}`}
          >
            <LayoutDashboard size={20} strokeWidth={1.75} aria-hidden="true" />
            Dashboard
          </Link>
          <Link
            href="/account/orders"
            aria-current={isOrdersActive ? "page" : undefined}
            className={`flex min-h-[44px] items-center rounded-lg px-3  gap-2 text-sm font-medium hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] ${isOrdersActive ? "bg-[#efe7dd]" : ""}`}
          >
            <Package size={20} strokeWidth={1.75} aria-hidden="true" />
            Orders
          </Link>
          <Link
            href="/account/address"
            aria-current={pathname === "/account/address" ? "page" : undefined}
            className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2  gap-2 focus-visible:outline-[#765341] ${pathname === "/account/address" ? "bg-[#efe7dd]" : ""}`}
          >
            <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
            Saved address
          </Link>
        </nav>
        <div className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4 sm:p-6">
          {props.children}
        </div>
      </div>
    </section>
  );
}

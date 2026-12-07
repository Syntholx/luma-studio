import { NavLink, Outlet } from "react-router-dom";

export function AccountPage(props: { email: string }) {
  return (
    <section className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center gap-4">
        <div className="grid size-[56px] shrink-0 place-items-center rounded-full bg-[#efe7dd]">
          <img src="/images/icons/user.svg" alt="" className="size-7" />
        </div>
        <h1 className="text-[28px] font-semibold">My Account</h1>
      </div>
      <p className="mt-[24px]">Email address:</p>
      <p className="font-[600]">{props.email}</p>
      <div className="mt-6 grid grid-cols-1 items-start gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
        <nav
          className="flex flex-col gap-1 rounded-xl border border-[#ded5cb] bg-white p-2
"
        >
          <NavLink
            to="."
            end
            className={({ isActive }) =>
              `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] ${isActive ? "bg-[#efe7dd]" : ""}`
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="orders"
            className={({ isActive }) =>
              `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] ${isActive ? "bg-[#efe7dd]" : ""}`
            }
          >
            Orders
          </NavLink>
          <NavLink
            to="address"
            className={({ isActive }) =>
              `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium hover:bg-[#efe7dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] ${isActive ? "bg-[#efe7dd]" : ""}`
            }
          >
            Saved address
          </NavLink>
        </nav>
        <div className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4 sm:p-6">
          <Outlet />
        </div>
      </div>
    </section>
  );
}

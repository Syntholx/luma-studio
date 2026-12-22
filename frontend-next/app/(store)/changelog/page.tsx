export default function Changelog() {
  return (
    <section className="max-w-[640px] py-[48px] items-center mx-auto ">
      <h1 className="mb-8 text-[28px] font-semibold">What's new</h1>
      <div className="divide-y divide-[#e5ddd3]">
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">22 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">
            Order details and printing
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Customers can now open individual orders from their Order history
              to view purchased items, quantities, prices and delivery details.
            </li>
            <li>
              A new Print order button allows customers to print their order
              confirmation or save it as a PDF.
            </li>
            <li>
              Administrators can now view detailed information about both guest
              and registered customer orders.
            </li>
            <li>
              New visual badges help administrators distinguish between Guest
              order and Registered customer.
            </li>
            <li>
              Search, sorting and pagination settings are preserved when
              administrators return to the orders list.
            </li>
            <li>
              Order details are protected by access checks to ensure customers
              can only view their own orders.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">19 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">
            Store improvements and admin panel updates
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Administrators can now search orders by their full or partial
              order number.
            </li>
            <li>
              Orders can be sorted by date or total amount, in ascending or
              descending order.
            </li>
            <li> Users can be sorted alphabetically by email address.</li>
            <li>
              Both the <strong> Orders </strong> and <strong> Users </strong>
              tables now display 10 entries per page, with pagination that works
              alongside search, filters and sorting.
            </li>
            <li>
              New orders receive shorter, more readable order numbers, such as
              <strong> 2026-000001</strong>. Existing order numbers remain
              supported.
            </li>
            <li>
              A new information banner reminds visitors that Luma Studio is a
              demonstration store and that only fictional personal details
              should be used.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">15 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">Admin user filtering</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Administrators can now filter users by role, choosing between all
              users, administrators and customers.
            </li>
            <li>
              Role filters can be combined with email search to narrow down
              results. Clearing or closing the search resets both filters and
              restores the full user list.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">14 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">
            Sign-in and admin panel improvements
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              After signing in, you are now automatically redirected to your
              account dashboard.
            </li>
            <li>
              Administrators can now search users by email, see the number of
              matching results and quickly clear or close the search to restore
              the full user list.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">13 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">Admin dashboard</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Administrators can now open <strong>Admin panel</strong> from the
              store header to see active orders, their total value, and the
              number of registered accounts and products.
            </li>
            <li>
              The new read-only Orders and Users pages show order details and
              account roles.
            </li>
            <li>Look for the new Luma monogram in your browser tab.</li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">12 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">
            Print order confirmation
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              You can now print a confirmation for a single order or save it as
              a PDF. In your order history, select <strong>Print order</strong>{" "}
              to get a confirmation with that order’s number, date, items and
              total.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">6 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">Saved addresses</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              You can now save a demo address to your account. It stays
              available after you refresh the page or sign in again. Choose Edit
              address to update it, or Cancel to keep your saved address.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">5 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">Demo address</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Enter a fictional street address, postal code, and city in My
              Account.
            </li>
            <li>
              Select Save address to see a summary. If you edit the form, the
              summary updates only when you save again.
            </li>
            <li>Refreshing the page clears the saved address.</li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">3 December 2026</time>
          <h2 className="mt-2 text-xl font-semibold">
            Demo accounts and order history
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Create a demo account with a fictional email address, or continue
              shopping as a guest.
            </li>
            <li>
              Sign in and open My Account to see the orders you placed while
              signed in over the past 24 hours.
            </li>
            <li>
              Each order shows its number, date, total, and the items you
              bought, including sizes and quantities.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">25 November 2026</time>
          <h2 className="mt-2 text-xl font-semibold">English storefront</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>Browse the store and product catalogue in English.</li>
            <li>Product prices and delivery costs are now shown in euros.</li>
            <li>
              Open product search from the header and expand the filters only
              when you need them.
            </li>
          </ul>
        </article>
        <article className="py-6 first:pt-0 last:pb-0">
          <time className="block text-sm text-[#6b6259]">15 November 2026</time>
          <h2 className="mt-2 text-xl font-semibold">Luma Studio goes live</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            <li>
              Explore the demo jewellery collection and see which sizes are
              available.
            </li>
            <li>
              Add items to your cart, change quantities and try the demo
              checkout without creating an account.
            </li>
            <li>
              Choose pickup or courier delivery. No real payments are taken.
            </li>
          </ul>
        </article>
      </div>
    </section>
  );
}

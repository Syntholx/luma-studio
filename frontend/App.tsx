import { HomePage } from "./components/HomePage";
import { AccountPage } from "./components/AccountPage";
import {
  Navigate,
  Routes,
  Route,
  useLocation,
  useParams,
} from "react-router-dom";
import { ProductDetailsPage } from "./components/ProductDetailsPage";
import { Link } from "react-router-dom";
import { CartPage } from "./components/CartPage";
import { CheckoutPage } from "./components/CheckoutPage";
import { useCatalog } from "./hooks/useCatalog";
import { useCart } from "./hooks/useCart";
import { useEffect, useState } from "react";
import { RegisterPage } from "./components/RegisterPage";
import { LoginPage } from "./components/LoginPage";
import { getCurrentAccount } from "./services/auth";
import { logoutAccount } from "./services/auth";
import { AccountOrders } from "./components/AccountOrders.tsx";
import { AccountAddress } from "./components/AccountAddress.tsx";
import { AccountDashboard } from "./components/AccountDashboard";
const accountsEnabled = import.meta.env.VITE_ACCOUNTS_ENABLED !== "false";

const legacySlugs = new Map([
  ["naszyjnik-sol", "sol-necklace"],
  ["bransoletka-aura", "aura-bracelet"],
  ["kolczyki-luna", "luna-earrings"],
]);

function LegacyProductRedirect() {
  const { slug = "" } = useParams();
  return (
    <Navigate
      replace
      to={`/products/${encodeURIComponent(legacySlugs.get(slug) ?? slug)}`}
    />
  );
}

export function App() {
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [account, setAccount] = useState<{ id: string; email: string } | null>(
    null,
  );
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname === "/" && (hash === "#collection" || hash === "#kolekcja")) {
      document.getElementById("collection")?.scrollIntoView?.();
    }
  }, [pathname, hash]);
  useEffect(() => {
    if (!accountsEnabled) return;
    let ignore = false;
    async function loadSession() {
      try {
        const result = await getCurrentAccount();
        if (!ignore) {
          setAccount(result);
        }
      } catch (error) {
        if (!ignore) {
          setSessionError("Could not check your session.");
        }
      } finally {
        if (!ignore) {
          setIsSessionLoading(false);
        }
      }
    }
    void loadSession();
    return () => {
      ignore = true;
    };
  }, []);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchProducts, setSearchProducts] = useState("");
  const { catalogProducts, isCatalogLoading, catalogError, loadCatalog } =
    useCatalog();
  const {
    clearCart,
    addToCart,
    removeFromCart,
    changeQuantity,
    cartQuantity,
    cart,
  } = useCart({ catalogProducts });
  const [isSigningOut, setSigningOut] = useState(false);
  const [logoutMessage, setLogoutMessage] = useState("");

  async function handleSignOut() {
    setSigningOut(true);
    setLogoutMessage("");
    try {
      await logoutAccount();
      setAccount(null);
    } catch (error) {
      setLogoutMessage("Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="w-full max-w-[1120px] mx-auto px-[24px] py-[24px] flex flex-col md:flex-row items-center justify-between gap-4">
        <Link to="/" className="text-xl font-bold">
          Luma Studio
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex gap-x-2 gap-y-1 md:gap-6 flex-wrap justify-center"
        >
          <Link
            to="/#collection"
            className="min-h-[44px] inline-flex items-center"
          >
            Collection
          </Link>
          <button
            className="whitespace-nowrap"
            type="button"
            aria-expanded={isSearchOpen}
            onClick={() => setIsSearchOpen((open) => !open)}
          >
            🔍 Search
          </button>
          {accountsEnabled && (
            <>
              {isSessionLoading ? (
                <span role="status">Checking session...</span>
              ) : sessionError ? null : account ? (
                <span className="min-h-[44px] inline-flex items-center">
                  <Link
                    to="/account"
                    className="inline-flex items-center gap-2"
                  >
                    Account
                    <img
                      src="/images/icons/user.svg"
                      alt=""
                      width={20}
                      height={20}
                    />
                  </Link>
                </span>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="min-h-[44px] inline-flex items-center"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="min-h-[44px] inline-flex items-center"
                  >
                    Create an account
                  </Link>
                </>
              )}

              {account && (
                <button
                  className="whitespace-nowrap"
                  type="button"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              )}
            </>
          )}

          <Link
            to="/cart"
            className="min-h-[44px] inline-flex items-center whitespace-nowrap"
          >
            Cart ({cartQuantity})
          </Link>
        </nav>
        {logoutMessage !== "" && accountsEnabled && (
          <p role="alert" className="text-[#9f2929]">
            {logoutMessage}
          </p>
        )}
        {sessionError !== "" && pathname !== "/account" && (
          <p className="text-[#9f2929]" role="alert">
            {sessionError}
          </p>
        )}
      </header>

      <main className="max-w-[1120px] mx-auto px-[24px]">
        {isSearchOpen && (
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products..."
            className="block min-h-[44px] w-full rounded-lg border border-[#e5ddd3] bg-white px-3 text-sm text-[#29241f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] md:ml-auto md:max-w-[320px]"
            value={searchProducts}
            onChange={(event) => setSearchProducts(event.currentTarget.value)}
          />
        )}
        <Routes>
          <Route path="/produkty/:slug" element={<LegacyProductRedirect />} />
          <Route path="/koszyk" element={<Navigate replace to="/cart" />} />
          <Route
            path="/zamowienie"
            element={<Navigate replace to="/checkout" />}
          />
          <Route
            path="/"
            element={
              <HomePage
                onRetry={loadCatalog}
                catalogProducts={catalogProducts}
                isCatalogLoading={isCatalogLoading}
                catalogError={catalogError}
                searchProducts={searchProducts}
                onClearSearch={() => setSearchProducts("")}
              />
            }
          />
          <Route
            path={"/products/:slug"}
            element={
              <ProductDetailsPage
                onAddCart={addToCart}
                products={catalogProducts}
                isLoading={isCatalogLoading}
                catalogError={catalogError}
                onRetry={loadCatalog}
              />
            }
          />
          <Route
            path="*"
            element={
              <section className="py-[48px]">
                <h1 className="text-[30px] font-[600]">Page not found</h1>
                <Link
                  to="/"
                  className="mt-[24px] min-h-[44px]  inline-flex items-center text-[#765341] font-[600] hover:underline"
                >
                  Back to home
                </Link>
              </section>
            }
          />
          <Route
            path={"/cart"}
            element={
              <CartPage
                isLoading={isCatalogLoading}
                onClearCart={clearCart}
                catalogError={catalogError}
                onRetry={loadCatalog}
                items={cart}
                products={catalogProducts}
                onRemoveFromCart={removeFromCart}
                onChangeQuantity={changeQuantity}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <CheckoutPage
                items={cart}
                onClearCart={clearCart}
                products={catalogProducts}
                isLoading={isCatalogLoading}
                catalogError={catalogError}
                onRetry={loadCatalog}
              />
            }
          />
          {accountsEnabled && (
            <>
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/login"
                element={<LoginPage onSignedIn={setAccount} />}
              />
            </>
          )}
          <Route
            path="/changelog"
            element={
              <section className="max-w-[640px] py-[48px] items-center mx-auto ">
                <h1 className="mb-8 text-[28px] font-semibold">What's new</h1>
                <div className="divide-y divide-[#e5ddd3]">
                  <article className="py-6 first:pt-0 last:pb-0">
                    <time className="block text-sm text-[#6b6259]">
                      6 December 2026
                    </time>
                    <h2 className="mt-2 text-xl font-semibold">
                      Saved addresses
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                      <li>
                        You can now save a demo address to your account. It
                        stays available after you refresh the page or sign in
                        again. Choose Edit address to update it, or Cancel to
                        keep your saved address.
                      </li>
                    </ul>
                  </article>
                  <article className="py-6 first:pt-0 last:pb-0">
                    <time className="block text-sm text-[#6b6259]">
                      5 December 2026
                    </time>
                    <h2 className="mt-2 text-xl font-semibold">Demo address</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                      <li>
                        Enter a fictional street address, postal code, and city
                        in My Account.
                      </li>
                      <li>
                        Select Save address to see a summary. If you edit the
                        form, the summary updates only when you save again.
                      </li>
                      <li>Refreshing the page clears the saved address.</li>
                    </ul>
                  </article>
                  <article className="py-6 first:pt-0 last:pb-0">
                    <time className="block text-sm text-[#6b6259]">
                      3 December 2026
                    </time>
                    <h2 className="mt-2 text-xl font-semibold">
                      Demo accounts and order history
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                      <li>
                        Create a demo account with a fictional email address, or
                        continue shopping as a guest.
                      </li>
                      <li>
                        Sign in and open My Account to see the orders you placed
                        while signed in over the past 24 hours.
                      </li>
                      <li>
                        Each order shows its number, date, total, and the items
                        you bought, including sizes and quantities.
                      </li>
                    </ul>
                  </article>
                  <article className="py-6 first:pt-0 last:pb-0">
                    <time className="block text-sm text-[#6b6259]">
                      25 November 2026
                    </time>
                    <h2 className="mt-2 text-xl font-semibold">
                      English storefront
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                      <li>
                        Browse the store and product catalogue in English.
                      </li>
                      <li>
                        Product prices and delivery costs are now shown in
                        euros.
                      </li>
                      <li>
                        Open product search from the header and expand the
                        filters only when you need them.
                      </li>
                    </ul>
                  </article>
                  <article className="py-6 first:pt-0 last:pb-0">
                    <time className="block text-sm text-[#6b6259]">
                      15 November 2026
                    </time>
                    <h2 className="mt-2 text-xl font-semibold">
                      Luma Studio goes live
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                      <li>
                        Explore the demo jewellery collection and see which
                        sizes are available.
                      </li>
                      <li>
                        Add items to your cart, change quantities and try the
                        demo checkout without creating an account.
                      </li>
                      <li>
                        Choose pickup or courier delivery. No real payments are
                        taken.
                      </li>
                    </ul>
                  </article>
                </div>
              </section>
            }
          />
          {accountsEnabled && (
            <Route
              path="/account"
              element={
                isSessionLoading ? (
                  <span role="status">Checking session...</span>
                ) : sessionError ? (
                  <span role="alert">{sessionError}</span>
                ) : account ? (
                  <AccountPage email={account.email} />
                ) : (
                  <Navigate replace to="/login" />
                )
              }
            >
              <Route path="orders" element={<AccountOrders />} />
              <Route path="address" element={<AccountAddress />} />
              <Route index element={<AccountDashboard />} />
            </Route>
          )}
        </Routes>
      </main>
      <footer className="max-w-[1120px] mx-auto py-[32px] px-[24px]">
        <p>© 2026 Luma Studio</p>
        <p>Delicate jewellery with a touch of colour.</p>
        <p>Demo store. No real purchases are made.</p>
        <Link
          to="/changelog"
          className="mt-[16px] min-h-[44px] inline-flex items-center w-fit text-[#765341] font-[600] underline"
        >
          What's new
        </Link>
      </footer>
    </>
  );
}

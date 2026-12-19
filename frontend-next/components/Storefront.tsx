"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Account } from "@/types/account.ts";
import {
  ShoppingBag,
  LayoutGrid,
  Search,
  UserRound,
  Shield,
  LogOut,
  LogIn,
  UserRoundPlus,
  Info,
} from "lucide-react";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useCatalog } from "../hooks/useCatalog";
import { useCart } from "../hooks/useCart";
import { getCurrentAccount, logoutAccount } from "../services/auth";
function useStoreState(accountsEnabled: boolean) {
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [account, setAccount] = useState<Account | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    const hash = window.location.hash;
    if (pathname === "/" && (hash === "#collection" || hash === "#kolekcja")) {
      document.getElementById("collection")?.scrollIntoView?.();
    }
  }, [pathname]);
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

  return {
    loadCatalog,
    catalogProducts,
    isCatalogLoading,
    catalogError,
    searchProducts,
    setSearchProducts,
    addToCart,
    clearCart,
    cart,
    removeFromCart,
    changeQuantity,
    setAccount,
    account,
    isSessionLoading,
    sessionError,
    accountsEnabled,
    cartQuantity,
    isSearchOpen,
    setIsSearchOpen,
    logoutMessage,
    isSigningOut,
    handleSignOut,
    pathname,
  };
}
const Store = createContext<ReturnType<typeof useStoreState> | null>(null);
export function useStore() {
  const value = useContext(Store);
  if (!value) throw new Error("Missing storefront");
  return value;
}
export function Storefront({
  children,
  accountsEnabled,
  demoMode,
}: {
  children: ReactNode;
  accountsEnabled: boolean;
  demoMode: boolean;
}) {
  const state = useStoreState(accountsEnabled);
  const {
    cartQuantity,
    isSearchOpen,
    setIsSearchOpen,
    logoutMessage,
    isSigningOut,
    handleSignOut,
    pathname,
    isSessionLoading,
    sessionError,
    account,
    searchProducts,
    setSearchProducts,
  } = state;
  return (
    <Store.Provider value={state}>
      {demoMode && (
        <p className="flex items-center justify-center gap-2 bg-[#efe7dd] px-4 py-2 text-center text-sm text-[#765341] print:hidden">
          <Info
            size={16}
            strokeWidth={1.5}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>
            This store is for demonstration purposes only. No real purchases are
            made. Please use fictional data.
          </span>
        </p>
      )}

      <header className="w-full max-w-[1120px] mx-auto px-[24px] py-[24px] flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center"
        >
          <img
            src="/images/luma-studio.png"
            alt="Luma Studio"
            width={1316}
            height={422}
            className="h-auto w-[100px] md:w-[120px]"
          />
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex gap-x-2 gap-y-1 md:gap-6 flex-wrap justify-center"
        >
          <Link
            href="/#collection"
            className="min-h-[44px] inline-flex items-center gap-2"
          >
            <LayoutGrid size={20} strokeWidth={1.75} aria-hidden="true" />
            Collection
          </Link>
          <button
            className="min-h-[44px] inline-flex items-center gap-2 whitespace-nowrap"
            type="button"
            aria-expanded={isSearchOpen}
            onClick={() => setIsSearchOpen((open) => !open)}
          >
            <Search size={18} strokeWidth={1.75} aria-hidden="true" />
            Search
          </button>
          {accountsEnabled && (
            <>
              {isSessionLoading ? (
                <span role="status">Checking session...</span>
              ) : sessionError ? null : account ? (
                <span className="min-h-[44px] inline-flex items-center gap-2">
                  <Link
                    href="/account"
                    className="inline-flex items-center gap-2"
                  >
                    <UserRound
                      size={20}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    Account
                  </Link>
                </span>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="min-h-[44px] inline-flex items-center gap-2"
                  >
                    <LogIn size={20} strokeWidth={1.75} aria-hidden="true" />
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="min-h-[44px] inline-flex items-center gap-2"
                  >
                    <UserRoundPlus
                      size={20}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    Create an account
                  </Link>
                </>
              )}
              {account?.isAdmin && (
                <Link
                  href="/admin"
                  className="min-h-[44px] inline-flex items-center whitespace-nowrap gap-2"
                >
                  <Shield size={20} strokeWidth={1.75} aria-hidden="true" />
                  Admin panel
                </Link>
              )}
              {account && (
                <button
                  className="min-h-[44px] inline-flex items-center gap-2 whitespace-nowrap"
                  type="button"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                >
                  <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                  Sign out
                </button>
              )}
            </>
          )}

          <Link
            href="/cart"
            className="min-h-[44px] inline-flex items-center whitespace-nowrap gap-2"
          >
            <ShoppingBag size={20} strokeWidth={1.75} aria-hidden="true" />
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
        {children}
      </main>
      <footer className="max-w-[1120px] mx-auto py-[32px] px-[24px] print:hidden">
        <p>© 2026 Luma Studio</p>
        <p>Delicate jewellery with a touch of colour.</p>

        <Link
          href="/changelog"
          className="mt-[16px] min-h-[44px] inline-flex items-center w-fit text-[#765341] font-[600] underline"
        >
          What's new
        </Link>
      </footer>
    </Store.Provider>
  );
}

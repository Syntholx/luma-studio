import { Component, type ReactNode } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Storefront } from "../components/Storefront";
import Home from "../app/(store)/page";
import Product from "../app/(store)/products/[slug]/page";
import Cart from "@/app/(store)/cart/page";
import Account from "../app/(store)/account/layout";
import Dashboard from "../app/(store)/account/page";
import Login from "@/app/(store)/login/page";
class RedirectBoundary extends Component<
  { children: ReactNode },
  { error?: Error }
> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error?.message === "Redirect:/login")
      return <Navigate to="/login" replace />;
    if (this.state.error) throw this.state.error;
    return this.props.children;
  }
}
export function App() {
  return (
    <Storefront accountsEnabled demoMode>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products/:slug" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route
          path="/account"
          element={
            <RedirectBoundary>
              <Account>
                <Dashboard />
              </Account>
            </RedirectBoundary>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route
          path="/produkty/bransoletka-aura"
          element={<Navigate to="/products/aura-bracelet" />}
        />
      </Routes>
    </Storefront>
  );
}

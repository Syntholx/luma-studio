"use client";
import { useStore } from "@/components/Storefront";
import { CheckoutPage } from "@/components/CheckoutPage";
export default function Page() {
  const {
    cart,
    clearCart,
    catalogProducts,
    isCatalogLoading,
    catalogError,
    loadCatalog,
  } = useStore();
  return (
    <CheckoutPage
      items={cart}
      onClearCart={clearCart}
      products={catalogProducts}
      isLoading={isCatalogLoading}
      catalogError={catalogError}
      onRetry={loadCatalog}
    />
  );
}

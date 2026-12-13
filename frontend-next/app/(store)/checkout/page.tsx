"use client";
import { useStore } from "@/components/Storefront.tsx";
import { CheckoutPage } from "@/components/CheckoutPage.tsx";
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

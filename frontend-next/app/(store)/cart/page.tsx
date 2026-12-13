"use client";
import { useStore } from "@/components/Storefront.tsx";
import { CartPage } from "@/components/CartPage.tsx";
export default function Page() {
  const {
    isCatalogLoading,
    clearCart,
    catalogError,
    loadCatalog,
    cart,
    catalogProducts,
    removeFromCart,
    changeQuantity,
  } = useStore();
  return (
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
  );
}

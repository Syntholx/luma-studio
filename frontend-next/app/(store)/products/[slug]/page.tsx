"use client";
import { useStore } from "@/components/Storefront";
import { ProductDetailsPage } from "@/components/ProductDetailsPage";
export default function Page() {
  const {
    addToCart,
    catalogProducts,
    isCatalogLoading,
    catalogError,
    loadCatalog,
  } = useStore();
  return (
    <ProductDetailsPage
      onAddCart={addToCart}
      products={catalogProducts}
      isLoading={isCatalogLoading}
      catalogError={catalogError}
      onRetry={loadCatalog}
    />
  );
}

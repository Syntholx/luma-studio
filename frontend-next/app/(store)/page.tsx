"use client";
import { useStore } from "@/components/Storefront";
import { HomePage } from "@/components/HomePage";
export default function Page() {
  const {
    loadCatalog,
    catalogProducts,
    isCatalogLoading,
    catalogError,
    searchProducts,
    setSearchProducts,
  } = useStore();
  return (
    <HomePage
      onRetry={loadCatalog}
      catalogProducts={catalogProducts}
      isCatalogLoading={isCatalogLoading}
      catalogError={catalogError}
      searchProducts={searchProducts}
      onClearSearch={() => setSearchProducts("")}
    />
  );
}

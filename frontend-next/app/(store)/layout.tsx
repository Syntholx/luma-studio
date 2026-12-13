import { Storefront } from "@/components/Storefront.tsx";
import { accountsEnabled } from "@/server/http.ts";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Storefront accountsEnabled={accountsEnabled()}>{children}</Storefront>
  );
}

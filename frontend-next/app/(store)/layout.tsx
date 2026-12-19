import { Storefront } from "@/components/Storefront.tsx";
import { accountsEnabled } from "@/server/http.ts";
import { demoMode } from "@/server/config.ts";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Storefront demoMode={demoMode} accountsEnabled={accountsEnabled()}>
      {children}
    </Storefront>
  );
}

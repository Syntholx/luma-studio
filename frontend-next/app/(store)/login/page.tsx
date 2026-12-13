"use client";
import { useStore } from "@/components/Storefront.tsx";
import { LoginPage } from "@/components/LoginPage.tsx";
import { notFound } from "next/navigation";
export default function Page() {
  const { setAccount, accountsEnabled } = useStore();
  if (!accountsEnabled) notFound();
  return <LoginPage onSignedIn={setAccount} />;
}

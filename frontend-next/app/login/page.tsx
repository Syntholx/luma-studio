"use client";
import { useStore } from "@/components/Storefront";
import { LoginPage } from "@/components/LoginPage";
import { notFound } from "next/navigation";
export default function Page() {
  const { setAccount, accountsEnabled } = useStore();
  if (!accountsEnabled) notFound();
  return <LoginPage onSignedIn={setAccount} />;
}

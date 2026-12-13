"use client";
import { redirect, notFound } from "next/navigation";
import { useStore } from "@/components/Storefront";
import { AccountPage } from "@/components/AccountPage";
export default function Layout({ children }: { children: React.ReactNode }) {
  const { account, accountsEnabled, isSessionLoading, sessionError } =
    useStore();
  if (!accountsEnabled) notFound();
  if (isSessionLoading) return <span role="status">Checking session...</span>;
  if (sessionError) return <span role="alert">{sessionError}</span>;
  if (!account) redirect("/login");
  return <AccountPage email={account.email}>{children}</AccountPage>;
}

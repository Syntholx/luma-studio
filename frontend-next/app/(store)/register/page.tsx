"use client";
import { useStore } from "@/components/Storefront.tsx";
import { RegisterPage } from "@/components/RegisterPage.tsx";
import { notFound } from "next/navigation";
export default function Page() {
  const { accountsEnabled } = useStore();
  if (!accountsEnabled) notFound();
  return <RegisterPage />;
}

"use client";
import { useStore } from "@/components/Storefront";
import { RegisterPage } from "@/components/RegisterPage";
import { notFound } from "next/navigation";
export default function Page() {
  const { accountsEnabled } = useStore();
  if (!accountsEnabled) notFound();
  return <RegisterPage />;
}

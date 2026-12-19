import { orderDb } from "@/server/db.ts";
import { accountDb } from "@/server/db.ts";
import { products } from "@/server/catalog";
import { cookies } from "next/headers";
import { currentFromToken } from "@/server/accounts.ts";
import { redirect } from "next/navigation";
import { isOrderHistoryEntry } from "@/services/orders.ts";
import { isRecord } from "@/services/orders.ts";

export function getAdminSummary() {
  const result = orderDb
    .prepare(
      "SELECT COUNT(*) AS activeOrderCount, COALESCE(SUM(json_extract(ResponseJson, '$.grandTotal')), 0) AS totalOrderValue FROM Orders WHERE ExpiresAt > ?",
    )
    .get(Date.now());
  const registeredAccount = accountDb
    .prepare("SELECT COUNT(*) AS registeredAccountCount FROM Accounts")
    .get();
  if (
    !result ||
    !registeredAccount ||
    typeof result.activeOrderCount !== "number" ||
    typeof registeredAccount.registeredAccountCount !== "number" ||
    typeof result.totalOrderValue !== "number"
  ) {
    throw new Error("Could not retrieve admin summary");
  }
  const productCount = products.length;

  return {
    activeOrderCount: result.activeOrderCount,
    registeredAccountCount: registeredAccount.registeredAccountCount,
    productCount,
    totalOrderValue: result.totalOrderValue,
  };
}
export async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("__Host-luma-session")?.value;
  const account = await currentFromToken(token);
  if (!account) {
    return redirect("/login");
  }
  if (!account.IsAdmin) {
    return redirect("/account");
  }
  return account;
}
export function getAdminOrders() {
  const adminOrders = orderDb
    .prepare(
      "SELECT ResponseJson FROM Orders WHERE ExpiresAt > ? Order By ExpiresAt DESC, rowid DESC",
    )
    .all(Date.now());
  return adminOrders.map((order) => {
    if (typeof order.ResponseJson !== "string") {
      throw new Error("Could not retrieve admin order");
    }

    const data: unknown = JSON.parse(order.ResponseJson);

    if (!isRecord(data)) {
      throw new Error("We received incorrect data");
    }
    const normalizedOrder = {
      ...data,
      orderNumber: data.orderNumber ?? data.orderId,
    };
    if (!isOrderHistoryEntry(normalizedOrder)) {
      throw new Error("We received incorrect data");
    }
    return normalizedOrder;
  });
}
export function getAdminUsers() {
  const adminUsers = accountDb
    .prepare("SELECT Id, Email, IsAdmin FROM Accounts")
    .all();
  return adminUsers.map((user) => {
    if (
      typeof user.Id !== "string" ||
      typeof user.Email !== "string" ||
      typeof user.IsAdmin !== "number"
    ) {
      throw new Error("Could not retrieve admin user");
    }

    return {
      id: user.Id,
      email: user.Email,
      isAdmin: user.IsAdmin === 1,
    };
  });
}

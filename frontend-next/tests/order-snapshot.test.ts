// @vitest-environment node
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";

vi.mock("../server/accounts.ts", () => ({
  current: async () => ({ Id: "owner", IsAdmin: false }),
}));

vi.mock("../server/catalog.ts", () => ({
  products: [
    {
      id: 1,
      name: "Original bracelet",
      variants: [{ id: 202, size: "M", price: 19.99, isAvailable: true }],
    },
  ],
}));

test("history, details and retries retain the purchase after catalogue changes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "luma-snapshot-"));
  vi.stubEnv("Orders__DatabasePath", join(dir, "orders.db"));
  vi.stubEnv("Accounts__DatabasePath", join(dir, "accounts.db"));
  vi.stubEnv("DEMO_MODE", "true");
  vi.useFakeTimers({ toFake: ["setInterval"] });
  try {
    const { orderDb, accountDb } = await import("../server/db.ts");
    try {
      const { products } = await import("../server/catalog.ts");
      const { placeOrder, getOrders, getOrderDetails } =
        await import("../server/orders.ts");
      const key = randomUUID();
      const submit = (id: string) =>
        placeOrder(
          new Request("http://localhost/api/orders", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Idempotency-Key": id,
            },
            body: JSON.stringify({
              customerName: "Demo",
              email: "demo@example.test",
              deliveryMethodId: "pickup",
              pickupPoint: "ABC123",
              deliveryPrice: 0,
              grandTotal: 0,
              items: [
                { variantId: 202, quantity: 3, name: "Ignored", unitPrice: 0 },
              ],
            }),
          }),
        );
      const created = await submit(key);
      expect(created.status).toBe(201);
      const original = await created.json();
      expect(original).toMatchObject({
        items: [
          {
            productId: 1,
            variantId: 202,
            name: "Original bracelet",
            size: "M",
            quantity: 3,
            unitPrice: 19.99,
            lineTotal: 59.97,
          },
        ],
        totalQuantity: 3,
        totalPrice: 59.97,
        currency: "EUR",
        deliveryMethodId: "pickup",
        deliveryName: "Pickup point",
        pickupPoint: "ABC123",
        deliveryPrice: 9.99,
        grandTotal: 69.96,
      });

      products[0].name = "Updated bracelet";
      Object.assign(products[0].variants[0], { size: "XL", price: 99.95 });
      const fresh = await submit(randomUUID());
      expect(fresh.status).toBe(201);
      expect(await fresh.json()).toMatchObject({
        items: [{ name: "Updated bracelet", size: "XL", unitPrice: 99.95 }],
        deliveryPrice: 0,
        grandTotal: 299.85,
      });

      products.length = 0;
      expect((await submit(randomUUID())).status).toBe(409);
      const replay = await submit(key);
      expect(replay.status).toBe(200);
      expect(await replay.json()).toEqual(original);
      const req = new Request("http://localhost/api/account/orders");
      const details = await getOrderDetails(req, original.orderId);
      expect(await details.json()).toEqual({
        ...original,
        status: "Pending",
        statusHistory: [{ status: "Pending", changedAt: original.createdAt }],
      });
      const history = await (await getOrders(req)).json();
      expect(history).toHaveLength(2);
      expect(history).toContainEqual(
        expect.objectContaining({
          orderId: original.orderId,
          items: original.items,
          grandTotal: original.grandTotal,
        }),
      );
    } finally {
      orderDb.close();
      accountDb.close();
    }
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

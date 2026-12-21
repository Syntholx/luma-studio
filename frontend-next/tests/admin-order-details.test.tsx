import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { getAdminOrderDetails } from "@/services/orders.ts";
import { type AdminOrderConfirmation } from "@/types/orders.ts";
import AdminOrderDetails from "@/app/admin/orders/[orderId]/AdminOrderDetails.tsx";
import AdminOrderDetailsPage from "@/app/admin/orders/[orderId]/page.tsx";
import { MemoryRouter } from "react-router-dom";
import { requireAdmin } from "@/server/admin.ts";

vi.mock("@/server/admin.ts", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/services/orders.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/orders.ts")>();

  return {
    ...actual,
    getAdminOrderDetails: vi.fn(),
  };
});
const order: AdminOrderConfirmation = {
  orderId: "DEMO",
  orderNumber: "Demo-001",
  createdAt: "2026-12-20T14:30:00.000Z",
  currency: "EUR",
  expiresAt: "2026-12-21T14:30:00.000Z",
  totalQuantity: 1,
  totalPrice: 89.5,
  deliveryName: "Courier",
  deliveryMethodId: "courier",
  isDemo: true,
  pickupPoint: null,
  deliveryPrice: 14.99,
  grandTotal: 104.49,
  isGuest: true,
  items: [
    {
      productId: 1,
      variantId: 204,
      name: "Aura Bracelet",
      size: "S",
      unitPrice: 89.5,
      quantity: 1,
      lineTotal: 89.5,
    },
  ],
};
test("links back to the filtered admin table even when the order is unavailable", async () => {
  vi.mocked(getAdminOrderDetails).mockRejectedValueOnce(
    new Error("Unavailable"),
  );
  const page = await AdminOrderDetailsPage({
    params: Promise.resolve({ orderId: order.orderId }),
    searchParams: Promise.resolve({
      search: "A&B",
      sort: "total-desc",
      page: "2",
      unrelated: "ignored",
    }),
  });
  expect(requireAdmin).toHaveBeenCalledOnce();
  render(page, { wrapper: MemoryRouter });
  await screen.findByRole("alert");
  expect(screen.getByRole("link", { name: /Back to orders/ })).toHaveAttribute(
    "href",
    "/admin/orders?search=A%26B&sort=total-desc&page=2",
  );
});

test("displays guest order information for a guest purchase", async () => {
  vi.mocked(getAdminOrderDetails).mockResolvedValueOnce(order);
  render(<AdminOrderDetails orderId={order.orderId} />);
  expect(getAdminOrderDetails).toHaveBeenCalledWith("DEMO");
  expect(await screen.findByText("Demo-001")).toBeInTheDocument();
  expect(screen.getByText("Guest order")).toBeInTheDocument();
  expect(screen.queryByText("Registered customer")).not.toBeInTheDocument();
});

test("displays registered order information for a client order", async () => {
  const registered: AdminOrderConfirmation = {
    ...order,
    isGuest: false,
    orderId: "DEMO-02",
  };
  vi.mocked(getAdminOrderDetails).mockResolvedValueOnce(registered);
  render(<AdminOrderDetails orderId={registered.orderId} />);
  expect(getAdminOrderDetails).toHaveBeenCalledWith("DEMO-02");
  expect(await screen.findByText("Demo-001")).toBeInTheDocument();
  expect(screen.getByText("Registered customer")).toBeInTheDocument();
  expect(screen.queryByText("Guest order")).not.toBeInTheDocument();
});

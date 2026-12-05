import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { getOrderHistory } from "../services/orders.ts";
import { AccountPage } from "../components/AccountPage.tsx";
import type { OrderHistoryEntry } from "../orders.ts";
import userEvent from "@testing-library/user-event";
vi.mock("../services/orders", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/orders")>();

  return {
    ...actual,
    getOrderHistory: vi.fn(),
  };
});
test("shows a loading message until the empty order history arrives", async () => {
  let finishRequest!: (orders: OrderHistoryEntry[]) => void;
  const pendingHistory = new Promise<OrderHistoryEntry[]>((resolve) => {
    finishRequest = resolve;
  });
  vi.mocked(getOrderHistory).mockReturnValueOnce(pendingHistory);
  render(<AccountPage email="demo@example.test" />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading order history...",
  );
  expect(
    screen.queryByText("You haven't placed any orders yet"),
  ).not.toBeInTheDocument();
  finishRequest([]);
  expect(
    await screen.findByText("You haven't placed any orders yet"),
  ).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
test("shows the order number and purchased item name", async () => {
  const history: OrderHistoryEntry[] = [
    {
      currency: "EUR",
      createdAt: "2026-11-17T19:00:00Z",
      orderId: "DEMO-001-test",
      grandTotal: 283.5,
      items: [
        {
          productId: 1,
          variantId: 202,
          quantity: 3,
          name: "Aura Bracelet",
          size: "M",
          unitPrice: 94.5,
          lineTotal: 283.5,
        },
      ],
    },
  ];
  vi.mocked(getOrderHistory).mockResolvedValueOnce(history);
  render(<AccountPage email={"demo@example.test"} />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading order history...",
  );
  expect(await screen.findByText("DEMO-001-test")).toBeInTheDocument();
  expect(screen.getByText("Aura Bracelet")).toBeInTheDocument();
});
test("shows an alert when order history fails to load", async () => {
  vi.mocked(getOrderHistory).mockRejectedValueOnce(
    new Error("Failed to load order history."),
  );
  render(<AccountPage email={"demo@example.test"} />);
  expect(
    await screen.findByText("Could not load your order history."),
  ).toBeInTheDocument();
});

test("check form history address, when change address without click button to save, form don't save new details in history", async () => {
  vi.mocked(getOrderHistory).mockResolvedValueOnce([]);
  render(<AccountPage email="demo@example.test" />);
  const user = userEvent.setup();
  const cityInput = screen.getByRole("textbox", { name: "City" });
  await user.type(
    screen.getByRole("textbox", { name: "Street Address" }),
    "Demo Street 12",
  );
  await user.type(
    screen.getByRole("textbox", { name: "Postal Code" }),
    "1234GB",
  );
  await user.type(cityInput, "DemoCity");

  await user.click(screen.getByRole("button", { name: "Save address" }));
  await user.clear(cityInput);
  expect(screen.getByText("City: DemoCity")).toBeInTheDocument();
  expect(
    screen.getByText("Street Address: Demo Street 12"),
  ).toBeInTheDocument();
  expect(screen.getByText("Postal Code: 1234GB")).toBeInTheDocument();
  await user.type(screen.getByRole("textbox", { name: "City" }), "Demo-City");
  expect(screen.getByLabelText("City")).toHaveValue("Demo-City");
  expect(screen.getByText("City: DemoCity")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(screen.getByText("City: Demo-City")).toBeInTheDocument();
});

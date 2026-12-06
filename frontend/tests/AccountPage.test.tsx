import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { getOrderHistory } from "../services/orders.ts";
import { AccountPage } from "../components/AccountPage.tsx";
import type { OrderHistoryEntry } from "../orders.ts";
import userEvent from "@testing-library/user-event";
import {
  getAccountAddress,
  saveAccountAddress,
} from "../services/account-address.ts";
vi.mock("../services/orders", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/orders")>();

  return {
    ...actual,
    getOrderHistory: vi.fn(),
  };
});
vi.mock("../services/account-address.ts", () => ({
  getAccountAddress: vi.fn().mockResolvedValue(null),
  saveAccountAddress: vi.fn(),
}));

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

test("replaces the address form with the saved address after submission", async () => {
  vi.mocked(getOrderHistory).mockResolvedValueOnce([]);
  vi.mocked(getAccountAddress).mockResolvedValueOnce(null);
  vi.mocked(saveAccountAddress).mockResolvedValueOnce({
    streetAddress: "Demo Street 12",
    postalCode: "1234GB",
    city: "DemoCity",
  });
  render(<AccountPage email="demo@example.test" />);
  const user = userEvent.setup();
  const cityInput = await screen.findByRole("textbox", { name: "City" });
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
  expect(saveAccountAddress).toHaveBeenCalledWith({
    streetAddress: "Demo Street 12",
    postalCode: "1234GB",
    city: "DemoCity",
  });
  expect(
    await screen.findByRole("heading", { name: "Saved address" }),
  ).toBeInTheDocument();

  expect(
    screen.queryByRole("textbox", { name: "City" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("City: DemoCity")).toBeInTheDocument();
  expect(
    screen.getByText("Street Address: Demo Street 12"),
  ).toBeInTheDocument();
  expect(screen.getByText("Postal Code: 1234GB")).toBeInTheDocument();
});
test("shows an alert and keeps the entered address when saving fails", async () => {
  vi.mocked(getOrderHistory).mockResolvedValueOnce([]);
  vi.mocked(getAccountAddress).mockResolvedValueOnce(null);
  vi.mocked(saveAccountAddress).mockRejectedValueOnce("network error");
  render(<AccountPage email="demo@example.test" />);
  const user = userEvent.setup();
  const cityInput = await screen.findByRole("textbox", { name: "City" });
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
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not save your address.",
  );

  expect(screen.getByRole("textbox", { name: "Street Address" })).toHaveValue(
    "Demo Street 12",
  );
  expect(screen.getByRole("textbox", { name: "Postal Code" })).toHaveValue(
    "1234GB",
  );
  expect(screen.getByRole("textbox", { name: "City" })).toHaveValue("DemoCity");
});
test("keeps the saved address when editing is cancelled", async () => {
  vi.mocked(getOrderHistory).mockResolvedValueOnce([]);
  vi.mocked(getAccountAddress).mockResolvedValueOnce({
    streetAddress: "Street-Address-Test",
    postalCode: "Test-postalCode",
    city: "Test-City",
  });
  render(<AccountPage email="demo@example.test" />);
  const user = userEvent.setup();
  const editButton = await screen.findByRole("button", {
    name: "Edit address",
  });
  await user.click(editButton);
  await user.clear(screen.getByRole("textbox", { name: "City" }));
  await user.type(screen.getByRole("textbox", { name: "City" }), "Demo-City");
  const cancelButton = await screen.findByRole("button", { name: "Cancel" });
  await user.click(cancelButton);
  expect(saveAccountAddress).not.toHaveBeenCalled();
  expect(screen.getByText("City: Test-City")).toBeInTheDocument();
});
test("shows the updated address after saving an edit", async () => {
  vi.mocked(getOrderHistory).mockResolvedValueOnce([]);
  vi.mocked(getAccountAddress).mockResolvedValueOnce({
    streetAddress: "Street-Address-Test",
    postalCode: "Test-postalCode",
    city: "Test-City",
  });
  vi.mocked(saveAccountAddress).mockResolvedValueOnce({
    streetAddress: "Street-Address-Test",
    postalCode: "Test-postalCode",
    city: "Demo-City",
  });
  render(<AccountPage email="demo@example.test" />);
  const user = userEvent.setup();
  const editButton = await screen.findByRole("button", {
    name: "Edit address",
  });
  await user.click(editButton);
  await user.clear(screen.getByRole("textbox", { name: "City" }));
  await user.type(screen.getByRole("textbox", { name: "City" }), "Demo-City");
  const saveButton = await screen.findByRole("button", {
    name: "Save address",
  });
  await user.click(saveButton);
  expect(saveAccountAddress).toHaveBeenCalledTimes(1);
  expect(saveAccountAddress).toHaveBeenCalledWith({
    streetAddress: "Street-Address-Test",
    postalCode: "Test-postalCode",
    city: "Demo-City",
  });
  expect(await screen.findByText("City: Demo-City")).toBeInTheDocument();
});

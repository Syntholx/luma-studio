import { afterEach, expect, test, vi } from "vitest";
import {
  getAccountAddress,
  saveAccountAddress,
} from "../services/account-address.ts";
afterEach(() => {
  vi.unstubAllGlobals();
});
test("returns null when the account has no saved address", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);

  await expect(getAccountAddress()).resolves.toBeNull();
});

test("returns corect address history when account has saved address and we have HTTP 200", async () => {
  const address = {
    streetAddress: "Test Street",
    city: "Test City",
    postalCode: "01-234",
  };

  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response(JSON.stringify(address), { status: 200 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  await expect(getAccountAddress()).resolves.toEqual(address);
});
test("rejects an array when a single address is expected", async () => {
  const address = {
    streetAddress: "Test Street",
    city: "Test City",
    postalCode: "Test-PostalCode",
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(JSON.stringify([address]), { status: 200 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  await expect(getAccountAddress()).rejects.toThrow(
    "Invalid saved address response",
  );
});
test("rejects when the API returns 401", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 401 }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(getAccountAddress()).rejects.toThrow(
    "There was a problem retrieving the saved address.",
  );
});
test("sends the address with PUT and returns the saved address", async () => {
  const address = {
    streetAddress: "  Test Street  ",
    city: "Test City",
    postalCode: "01-234",
  };
  const savedAddress = {
    ...address,
    streetAddress: "Test Street",
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(JSON.stringify(savedAddress), { status: 200 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  await expect(saveAccountAddress(address)).resolves.toEqual(savedAddress);
  expect(fetchMock).toHaveBeenCalledWith("/api/account/address", {
    method: "PUT",
    body: JSON.stringify(address),
    headers: {
      "Content-Type": "application/json",
    },
  });
});

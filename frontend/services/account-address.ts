function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export type Address = {
  streetAddress: string;
  city: string;
  postalCode: string;
};
export function isAddress(value: unknown): value is Address {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.streetAddress === "string" &&
    typeof value.postalCode === "string" &&
    typeof value.city === "string"
  );
}

export async function getAccountAddress(): Promise<Address | null> {
  const addressResponse = await fetch("/api/account/address");
  if (addressResponse.status === 204) return null;
  if (addressResponse.status !== 200) {
    throw new Error("There was a problem retrieving the saved address.");
  }
  const data: unknown = await addressResponse.json();
  if (!isAddress(data)) {
    throw new Error("Invalid saved address response.");
  }
  return data;
}
export async function saveAccountAddress(address: Address): Promise<Address> {
  const addressResponse = await fetch("/api/account/address", {
    method: "PUT",
    body: JSON.stringify(address),
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (addressResponse.status !== 200) {
    throw new Error("Could not save your address.");
  }
  const data: unknown = await addressResponse.json();
  if (!isAddress(data)) {
    throw new Error("Invalid saved address response");
  }
  return data;
}

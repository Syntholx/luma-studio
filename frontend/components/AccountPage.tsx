import { formatPrice } from "../format-price.ts";
import { type FormEvent } from "react";
import { getOrderHistory } from "../services/orders.ts";
import type { OrderHistoryEntry } from "../orders.ts";
import { useEffect } from "react";
import { useState } from "react";
import { type Address } from "../services/account-address.ts";
import { getAccountAddress } from "../services/account-address.ts";
import { saveAccountAddress } from "../services/account-address.ts";
export function AccountPage(props: { email: string }) {
  const [orders, setOrders] = useState<OrderHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAddressLoading, setIsAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [savedAddress, setSavedAddress] = useState<Address | null>(null);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    async function loadHistoryOrder() {
      setError("");

      try {
        const history = await getOrderHistory();
        setOrders(history);
      } catch (error) {
        setError("Could not load your order history.");
      } finally {
        setIsLoading(false);
      }
    }
    void loadHistoryOrder();
  }, []);
  useEffect(() => {
    async function loadSavedAddress() {
      setAddressError("");
      try {
        const address = await getAccountAddress();
        setSavedAddress(address);
      } catch (error) {
        setAddressError("Could not load your address.");
      } finally {
        setIsAddressLoading(false);
      }
    }

    void loadSavedAddress();
  }, []);

  async function onHandleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const address = formData.get("address");
    const postalCode = formData.get("postal-code");
    const city = formData.get("city");
    if (
      typeof address !== "string" ||
      typeof postalCode !== "string" ||
      typeof city !== "string"
    )
      return;
    setSaveError("");
    setIsSaving(true);
    try {
      const saved = await saveAccountAddress({
        streetAddress: address,
        postalCode,
        city,
      });
      setSavedAddress(saved);
      setIsEditing(false);
    } catch (error) {
      setSaveError("Could not save your address.");
    } finally {
      setIsSaving(false);
    }
  }
  function handleEditAddress() {
    if (!savedAddress) return;
    setIsEditing(true);
  }
  return (
    <section className="max-w-[480px] py-[48px] items-center mx-auto">
      <div className="flex items-center gap-4">
        <div className="grid size-[56px] shrink-0 place-items-center rounded-full bg-[#efe7dd]">
          <img src="/images/icons/user.svg" alt="" className="size-7" />
        </div>
        <h1 className="text-[28px] font-semibold">My Account</h1>
      </div>
      <p className="mt-[24px]">Email address:</p>
      <p className="font-[600]">{props.email}</p>
      <section className="mt-8">
        <h2 className="mb-4 text-[22px] font-semibold">Order History</h2>
        {isLoading && <p role="status">Loading order history...</p>}
        {error && (
          <p role="alert" className="text-[#9f2929]">
            {error}
          </p>
        )}
        {orders.length === 0 && !error && !isLoading && (
          <p>You haven't placed any orders yet</p>
        )}
        <div className="grid gap-3">
          {orders.map((order) => (
            <article
              key={order.orderId}
              className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4"
            >
              <h3 className="wrap-anywhere text-base font-semibold">
                {order.orderId}
              </h3>
              <p className="text-sm text-[#6b6259]">
                {new Date(order.createdAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              <ul className="mt-4 grid gap-2">
                {order.items.map((item) => (
                  <li key={item.variantId}>
                    <span>{item.name}</span>
                    <span className="block text-sm text-[#6b6259]">
                      Size {item.size} · Qty {item.quantity}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-[#ded5cb] pt-3">
                <span>Total</span>
                <span className="text-lg font-semibold">
                  {formatPrice(order.grandTotal)}
                </span>
              </p>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-semibold mb-4 text-[22px] mt-4">Demo address</h2>
        {(savedAddress === null || isEditing) &&
          !isAddressLoading &&
          addressError === "" && (
            <>
              {savedAddress === null && <p>No saved address. </p>}

              <p className="text-[#765341] mb-2">
                Use a fictional address for this demo.
              </p>

              <form className="space-y-4" onSubmit={onHandleSubmit}>
                <div className="flex flex-col">
                  <label htmlFor="address" className="block">
                    Street Address
                  </label>
                  <input
                    defaultValue={savedAddress?.streetAddress ?? ""}
                    id="address"
                    name="address"
                    type="text"
                    required
                    className="bg-[white] border-[#e5ddd3] rounded-[8px] min-h-[44px] px-[12px] py-[10px] border-[1px]"
                  />
                </div>
                <div>
                  <label htmlFor="postal-code" className="block">
                    Postal Code
                  </label>
                  <input
                    defaultValue={savedAddress?.postalCode ?? ""}
                    id="postal-code"
                    name="postal-code"
                    type="text"
                    required
                    className="bg-[white] border-[#e5ddd3] rounded-[8px] min-h-[44px] px-[12px] py-[10px] border-[1px]"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block">
                    City
                  </label>
                  <input
                    defaultValue={savedAddress?.city ?? ""}
                    id="city"
                    name="city"
                    type="text"
                    required
                    className="bg-[white] border-[#e5ddd3] rounded-[8px] min-h-[44px] px-[12px] py-[10px] border-[1px] w-full"
                  />
                </div>

                {saveError && <p role="alert"> {saveError} </p>}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    disabled={isSaving}
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#765341] px-6 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Save address
                  </button>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="min-h-[44px] rounded-lg px-3 font-semibold text-[#765341] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </>
          )}

        {isAddressLoading && <p>Loading address...</p>}
        {addressError !== "" && <p>{addressError}</p>}
        {savedAddress !== null && !isEditing && (
          <section className="mt-6 min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4">
            <h3 className="mb-2 text-base font-semibold">Saved address</h3>
            <p className="wrap-anywhere text-sm leading-6">
              Street Address: {savedAddress.streetAddress}
            </p>
            <p className="wrap-anywhere text-sm leading-6">
              Postal Code: {savedAddress.postalCode}
            </p>
            <p className="wrap-anywhere text-sm leading-6">
              City: {savedAddress.city}
            </p>
            <button
              type="button"
              onClick={handleEditAddress}
              className="mt-3 min-h-[44px] rounded-lg border border-[#765341] px-4 font-semibold text-[#765341] hover:bg-[#faf6f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341]"
            >
              Edit address
            </button>
          </section>
        )}
      </section>
    </section>
  );
}

"use client";
import { type FormEvent, useEffect, useState } from "react";
import {
  type Address,
  getAccountAddress,
  saveAccountAddress,
} from "@/services/account-address";

export function SavedAddress() {
  const [isAddressLoading, setIsAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [savedAddress, setSavedAddress] = useState<Address | null>(null);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSavedAddress() {
      setAddressError("");
      try {
        const address = await getAccountAddress();
        if (active) setSavedAddress(address);
      } catch (error) {
        if (active) setAddressError("Could not load your address.");
      } finally {
        if (active) setIsAddressLoading(false);
      }
    }

    void loadSavedAddress();
    return () => {
      active = false;
    };
  }, []);

  function handleEditAddress() {
    if (!savedAddress) return;
    setIsEditing(true);
  }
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
  return (
    <section>
      <h2 className="font-semibold mb-4 text-xl mt-0">Demo address</h2>
      {(savedAddress === null || isEditing) &&
        !isAddressLoading &&
        addressError === "" && (
          <>
            {savedAddress === null && (
              <p className="mb-2">No saved address. </p>
            )}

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
  );
}

import { type FormEvent } from "react";
import { useState } from "react";
import { loginAccount } from "../services/auth";
import { InvalidCredentialsError } from "../services/auth";
import type { Account } from "@/types/account.ts";
import { useRouter } from "next/navigation";

export function LoginPage(props: { onSignedIn: (account: Account) => void }) {
  const [loginError, setLoginError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const email = formData.get("email");
    const password = formData.get("password");
    if (typeof email !== "string" || typeof password !== "string") return;
    const normalizedEmail = email.trim().toLowerCase();
    const form = event.currentTarget;
    setLoginError("");
    try {
      setIsSubmitting(true);
      const account = await loginAccount(normalizedEmail, password);
      props.onSignedIn(account);
      form.reset();
      router.replace("/account");
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        setLoginError("Incorrect email or password");
        return;
      }
      setLoginError("Could not sign in. Please try again.");
      return;
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="max-w-[480px] py-[48px] items-center mx-auto">
      <h1 className="font-[600] text-[28px] mb-[24px]">Sign in</h1>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col gap-[8px] mt-[8px]">
          <label htmlFor="email">Email address</label>
          <input
            className="bg-[white] border-[#e5ddd3] rounded-[8px] min-h-[44px] px-[12px] py-[10px] border-[1px]"
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
          ></input>
        </div>
        <div className="flex flex-col gap-[8px] mt-[8px]">
          <label htmlFor="password">Password</label>
          <input
            className="bg-[white] border-[#e5ddd3] rounded-[8px] min-h-[44px] px-[12px] py-[10px] border-[1px]"
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
          ></input>
        </div>
        <button
          disabled={isSubmitting}
          type="submit"
          className="px-[24px] rounded-[8px] mt-[12px] inline-flex self-start items-center justify-center min-h-[44px] text-[white] bg-[#765341] font-[600] disabled:opacity-[50%] disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Logging in..." : "Sign in"}
        </button>
        {loginError !== "" && (
          <p role="alert" className="text-[#9f2929]">
            {loginError}
          </p>
        )}
      </form>
    </section>
  );
}

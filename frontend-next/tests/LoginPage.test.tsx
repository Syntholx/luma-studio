import { expect, test, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { LoginPage } from "../components/LoginPage";
import { loginAccount } from "../services/auth";
import { InvalidCredentialsError } from "../services/auth";
import { replace } from "@/tests/navigation.ts";

vi.mock("../services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/auth")>();

  return {
    ...actual,
    loginAccount: vi.fn(),
  };
});
beforeEach(() => {
  replace.mockClear();
});
test("shows an error and keeps the email after a failed sign-in.", async () => {
  vi.mocked(loginAccount).mockRejectedValueOnce(
    new InvalidCredentialsError("Incorrect email or password"),
  );
  const onSignedIn = vi.fn();
  render(
    <MemoryRouter>
      <LoginPage onSignedIn={onSignedIn} />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText("Email address"),
    "luma-register-check@example.test",
  );
  await user.type(screen.getByLabelText("Password"), "Demo!Luma4827");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Incorrect email or password",
  );
  expect(onSignedIn).toHaveBeenCalledTimes(0);
  expect(screen.getByLabelText("Email address")).toHaveValue(
    "luma-register-check@example.test",
  );
  expect(replace).not.toHaveBeenCalled();
});

test("redirects to the account page after successful sign-in", async () => {
  vi.mocked(loginAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });
  const onSignedIn = vi.fn();
  render(
    <MemoryRouter>
      <LoginPage onSignedIn={onSignedIn} />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText("Email address"),
    "luma-register-check@example.test",
  );
  await user.type(screen.getByLabelText("Password"), "Demo!Luma4827");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(replace).toHaveBeenCalledWith("/account");
  expect(onSignedIn).toHaveBeenCalledWith({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });
  expect(onSignedIn).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("Email address")).toHaveValue("");
  expect(screen.getByLabelText("Password")).toHaveValue("");
});

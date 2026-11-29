import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { LoginPage } from "../components/LoginPage";
import { loginAccount } from "../services/auth";
import { InvalidCredentialsError } from "../services/auth";
vi.mock("../services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/auth")>();

  return {
    ...actual,
    loginAccount: vi.fn(),
  };
});
test("shows an error and keeps the email after a failed sign-in.", async () => {
  vi.mocked(loginAccount).mockRejectedValueOnce(
    new InvalidCredentialsError("Incorrect email or password"),
  );
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText("Email address"),
    "luma-register-check@example.test",
  );
  await user.type(screen.getByLabelText("Password"), "Demo!Luma4827");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByText("Incorrect email or password"),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Email address")).toHaveValue(
    "luma-register-check@example.test",
  );
});

test("sucess login and clear form", async () => {
  vi.mocked(loginAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
  });
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText("Email address"),
    "luma-register-check@example.test",
  );
  await user.type(screen.getByLabelText("Password"), "Demo!Luma4827");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Signed in")).toBeInTheDocument();
  expect(screen.getByLabelText("Email address")).toHaveValue("");
  expect(screen.getByLabelText("Password")).toHaveValue("");
});

import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { UsersTable } from "@/app/admin/users/UsersTable.tsx";
import { Account } from "@/types/account.ts";
import userEvent from "@testing-library/user-event";

const users: Account[] = [
  {
    id: "Ala",
    email: "Ala-test@example.test",
    isAdmin: false,
  },
  {
    id: "Bartek",
    email: "Bartek-test@example.test",
    isAdmin: false,
  },
];

test("filters users by email regardless of letter case", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "ALA");
  expect(screen.getByText("Users found: 1")).toBeInTheDocument();
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
});

test("shows an empty state when no users match the search", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "DAW");
  expect(screen.getByText("Users found: 0")).toBeInTheDocument();
  expect(screen.getByText("No users found")).toBeInTheDocument();
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Ala-test@example.test")).not.toBeInTheDocument();
});

test('"clears the search and restores all users"', async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "ALA");
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  const clearButton = screen.getByRole("button", { name: "Clear" });
  await user.click(clearButton);
  expect(searchUsers).toHaveValue("");
  expect(screen.getByText("Bartek-test@example.test")).toBeInTheDocument();
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  expect(screen.queryByText(/Users found:/)).not.toBeInTheDocument();
});
test("close button and restore all users", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "ALA");
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  const closeButton = screen.getByRole("button", { name: "Close" });
  await user.click(closeButton);

  expect(searchUsers).not.toBeInTheDocument();
  expect(screen.queryByText(/Users found:/)).not.toBeInTheDocument();
  expect(screen.getByText("Bartek-test@example.test")).toBeInTheDocument();
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  await user.click(searchButton);
  const newSearch = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  expect(newSearch).toHaveValue("");
});

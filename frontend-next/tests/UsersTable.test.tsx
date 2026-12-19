import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { UsersTable } from "@/app/admin/users/UsersTable.tsx";
import { Account } from "@/types/account.ts";
import userEvent from "@testing-library/user-event";
import { OrdersTable } from "@/app/admin/orders/OrdersTable.tsx";

const users: Account[] = [
  {
    id: "Ala",
    email: "Ala-test@example.test",
    isAdmin: true,
  },
  {
    id: "Bartek",
    email: "Bartek-test@example.test",
    isAdmin: false,
  },
];

const usersForPagination = Array.from({ length: 11 }, (_, index) => ({
  id: `user-${index + 1}`,
  email: `user-${String(index + 1).padStart(2, "0")}@example.test`,
  isAdmin: index === 10,
}));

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
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Administrator",
  );
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  const clearButton = screen.getByRole("button", { name: "Clear" });
  await user.click(clearButton);
  expect(searchUsers).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Filter by role" })).toHaveValue(
    "All",
  );
  expect(screen.getByText("Bartek-test@example.test")).toBeInTheDocument();
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  expect(screen.queryByText(/Users found:/)).not.toBeInTheDocument();
});
test("closes the search and resets both filters", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "ALA");
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Administrator",
  );
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  const closeButton = screen.getByRole("button", { name: "Close" });
  await user.click(closeButton);
  expect(
    screen.queryByRole("combobox", { name: "Filter by role" }),
  ).not.toBeInTheDocument();
  expect(searchUsers).not.toBeInTheDocument();
  expect(screen.queryByText(/Users found:/)).not.toBeInTheDocument();
  expect(screen.getByText("Bartek-test@example.test")).toBeInTheDocument();
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  await user.click(searchButton);
  const newSearch = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  expect(newSearch).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Filter by role" })).toHaveValue(
    "All",
  );
});
test("filters users by administrator role", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),

    "Administrator",
  );
  expect(screen.getByText("Ala-test@example.test")).toBeInTheDocument();
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Users found: 1")).toBeInTheDocument();
  const clearButton = screen.getByRole("button", { name: "Clear" });
  expect(clearButton).toBeInTheDocument();
});
test("combines email search with the selected role filter", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Administrator",
  );
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "Bartek");
  expect(screen.getByText("Users found: 0")).toBeInTheDocument();
  expect(screen.getByText("No users found")).toBeInTheDocument();
  expect(
    screen.queryByText("Bartek-test@example.test"),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Ala-test@example.test")).not.toBeInTheDocument();
});
test("filters users by customer role", async () => {
  render(<UsersTable users={users} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Customer",
  );
  expect(screen.getByText("Bartek-test@example.test")).toBeInTheDocument();
  expect(screen.queryByText("Ala-test@example.test")).not.toBeInTheDocument();
  expect(screen.getByText("Users found: 1")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
});

test("sorts users by email in ascending order by default", () => {
  render(<UsersTable users={[users[1], users[0]]} />);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("Ala-test@example.test");
  expect(rows[2]).toHaveTextContent("Bartek-test@example.test");
  expect(screen.getByRole("columnheader", { name: "Email" })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
});
test("sorts users by email in descending order", async () => {
  render(<UsersTable users={users} />);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("Ala-test@example.test");
  expect(rows[2]).toHaveTextContent("Bartek-test@example.test");
  const user = userEvent.setup();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Email Z-A",
  );
  const newRows = screen.getAllByRole("row");
  expect(newRows[1]).toHaveTextContent("Bartek-test@example.test");
  expect(newRows[2]).toHaveTextContent("Ala-test@example.test");
  expect(screen.getByRole("columnheader", { name: "Email" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
});
test("sorts users by email while search and role filters are active", async () => {
  const usersToSort: Account[] = [
    {
      id: "1",
      isAdmin: false,
      email: "ala-test@example.test",
    },
    {
      id: "2",
      isAdmin: false,
      email: "bartek-test@example.test",
    },
    {
      id: "3",
      isAdmin: true,
      email: "celina-test@example.test",
    },
    {
      id: "4",
      isAdmin: false,
      email: "damian@example.test",
    },
  ];
  render(<UsersTable users={usersToSort} />);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("ala-test@example.test");
  expect(rows[2]).toHaveTextContent("bartek-test@example.test");
  expect(rows[3]).toHaveTextContent("celina-test@example.test");
  expect(rows[4]).toHaveTextContent("damian@example.test");
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "-test");
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Customer",
  );
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Email Z-A",
  );
  const newRows = screen.getAllByRole("row");
  expect(newRows[1]).toHaveTextContent("bartek-test@example.test");
  expect(newRows[2]).toHaveTextContent("ala-test@example.test");
  expect(screen.queryByText("damian@example.test")).not.toBeInTheDocument();
  expect(
    screen.queryByText("celina-test@example.test"),
  ).not.toBeInTheDocument();
});

test("sorts users by email regardless of letter case", () => {
  const usersToSort: Account[] = [
    {
      id: "ALA",
      email: "ALA-test@example.test",
      isAdmin: false,
    },
    {
      id: "ala",
      email: "ala-test@example.test",
      isAdmin: false,
    },
  ];
  render(<UsersTable users={usersToSort} />);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("ALA-test@example.test");
  expect(rows[2]).toHaveTextContent("ala-test@example.test");
});
test("navigates between pages of users", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const nextRows = screen.getAllByRole("row");
  expect(nextRows).toHaveLength(2);
  expect(screen.getByText("user-11@example.test")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const firstRows = screen.getAllByRole("row");
  expect(firstRows).toHaveLength(11);
});
test("resets pagination when filtering users by role", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Next" }));
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by role" }),
    "Administrator",
  );
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(2);
  expect(screen.getByText("user-11@example.test")).toBeInTheDocument();
  expect(
    screen.queryByRole("navigation", { name: "Users pagination" }),
  ).not.toBeInTheDocument();
});
test("resets pagination when searching for a user", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "user-02");
  expect(
    screen.queryByRole("navigation", { name: "Users pagination" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("user-02@example.test")).toBeInTheDocument();
  expect(screen.getByText("Users found: 1")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(2);
});
test("resets pagination when sorting users by email", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("user-11@example.test");
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Sort by" }),
    "Email Z-A",
  );
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const nextRows = screen.getAllByRole("row");
  expect(nextRows[1]).toHaveTextContent("user-11@example.test");
  expect(nextRows[2]).toHaveTextContent("user-10@example.test");
  expect(nextRows[10]).toHaveTextContent("user-02@example.test");
});
test("resets pagination when clearing user filters", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "user-");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(2);
  const clearButton = screen.getByRole("button", { name: "Clear" });
  await user.click(clearButton);
  const nextRows = screen.getAllByRole("row");
  expect(nextRows).toHaveLength(11);
  expect(screen.getByRole("searchbox", { name: "Search users" })).toHaveValue(
    "",
  );
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
});
test("resets pagination when close button is clicked", async () => {
  render(<UsersTable users={usersForPagination} />);
  const user = userEvent.setup();
  const searchButton = screen.getByRole("button", { name: "Search" });
  await user.click(searchButton);
  const searchUsers = await screen.findByRole("searchbox", {
    name: "Search users",
  });
  await user.type(searchUsers, "user-");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(searchUsers).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Search" }));
  expect(screen.getByRole("searchbox", { name: "Search users" })).toHaveValue(
    "",
  );
});
test("hides pagination when there are exactly ten users", () => {
  const users = usersForPagination.slice(0, 10);
  render(<UsersTable users={users} />);
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(11);
  expect(
    screen.queryByRole("navigation", { name: "Users pagination" }),
  ).not.toBeInTheDocument();
});

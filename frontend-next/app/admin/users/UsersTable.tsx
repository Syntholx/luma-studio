"use client";
import { Account } from "@/types/account.ts";
import { useState } from "react";
import { Search, ArrowUp, ArrowDown } from "lucide-react";
import { Pagination } from "@/app/admin/Pagination.tsx";

export type UsersTableProps = {
  users: Account[];
};

export function UsersTable(props: UsersTableProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOption, setSortOption] = useState("email-asc");
  const [searchUsers, setSearchUsers] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const resetFilter = () => {
    setSearchUsers("");
    setRoleFilter("All");
    setCurrentPage(1);
  };

  const hasActiveFilters = searchUsers !== "" || roleFilter !== "All";
  const filteredUsers = props.users.filter((user) => {
    const matchesEmail = user.email
      .toLowerCase()
      .includes(searchUsers.toLowerCase());
    const matchesRole =
      roleFilter === "All" ||
      (roleFilter === "Customer" && user.isAdmin === false) ||
      (roleFilter === "Administrator" && user.isAdmin);

    return matchesEmail && matchesRole;
  });
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const emailA = a.email.toLowerCase();
    const emailB = b.email.toLowerCase();
    if (sortOption === "email-asc") {
      return emailA.localeCompare(emailB);
    }
    if (sortOption === "email-desc") {
      return emailB.localeCompare(emailA);
    }
    return 0;
  });

  const itemsPerPage = 10;
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedUsers = sortedUsers.slice(
    startIndex,
    startIndex + itemsPerPage,
  );
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={searchOpen}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#765341] px-4 text-sm font-semibold text-white hover:bg-[#5f4234]"
          onClick={() => {
            setSearchOpen((open) => !open);
            if (searchOpen) {
              resetFilter();
            }
          }}
        >
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
          {searchOpen ? "Close" : "Search"}
        </button>

        {searchOpen && (
          <input
            className="min-h-11 w-full rounded-lg border border-[#ded5cb] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#765341] sm:max-w-[320px]"
            type="search"
            placeholder="Search users..."
            aria-label="Search users"
            value={searchUsers}
            onChange={(event) => {
              setSearchUsers(event.target.value);
              setCurrentPage(1);
            }}
          ></input>
        )}
        {searchOpen && (
          <>
            <label
              htmlFor="sort-roles"
              className="text-sm font-medium text-[#765341]"
            >
              Filter by role
            </label>

            <select
              id="sort-roles"
              value={roleFilter}
              className="min-h-11 w-full rounded-lg border border-[#ded5cb] bg-white px-3 text-sm text-[#29241f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] sm:w-auto"
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Roles</option>
              <option value="Customer">Customer</option>
              <option value="Administrator">Administrator</option>
            </select>
          </>
        )}
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <label
            htmlFor="email-sort"
            className="text-sm font-medium text-[#765341]"
          >
            Sort by
          </label>
          <select
            className="min-h-11 w-full rounded-lg border border-[#ded5cb] bg-white px-3 text-sm text-[#29241f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765341] sm:w-auto"
            id="email-sort"
            name="email-sort"
            value={sortOption}
            onChange={(event) => {
              setSortOption(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="email-asc">Email A-Z</option>
            <option value="email-desc">Email Z-A</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="min-h-11 rounded-lg border border-[#ded5cb] bg-white px-4 text-sm font-medium text-[#765341] hover:bg-[#efe7dd]"
            onClick={resetFilter}
          >
            Clear
          </button>
        )}
      </div>
      {hasActiveFilters && (
        <p className="mt-2 text-sm text-[#765341]">
          Users found: {filteredUsers.length}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#ded5cb] bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="bg-[#efe7dd]">
            <tr>
              <th
                scope="col"
                className="px-5 py-4 font-semibold whitespace-nowrap"
              >
                User ID
              </th>
              <th
                scope="col"
                className="px-5 py-4 font-semibold whitespace-nowrap"
                aria-sort={
                  sortOption === "email-asc" ? "ascending" : "descending"
                }
              >
                <span className="inline-flex items-center gap-1">
                  Email
                  {sortOption === "email-asc" ? (
                    <ArrowUp size={16} aria-hidden="true" />
                  ) : (
                    <ArrowDown size={16} aria-hidden="true" />
                  )}
                </span>
              </th>
              <th
                scope="col"
                className="px-5 py-4 font-semibold whitespace-nowrap"
              >
                Role
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.map((user) => (
              <tr
                key={user.id}
                className="border-t border-[#ded5cb] transition-colors hover:bg-[#faf7f2]"
              >
                <td className="px-5 py-4 whitespace-nowrap">{user.id}</td>
                <td className="px-5 py-4 whitespace-nowrap">{user.email} </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  {user.isAdmin ? "Administrator" : "Customer"}
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="px-5 py-8 text-center text-[#765341]"
                >
                  No users found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        ariaLabel={"Users pagination"}
      />
    </>
  );
}

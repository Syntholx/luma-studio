import { getAdminUsers, requireAdmin } from "@/server/admin.ts";

export default async function UsersPage() {
  await requireAdmin();
  const users = getAdminUsers();
  return (
    <>
      <h1 className="text-3xl font-semibold">Users</h1>
      <p className="mt-2 text-sm text-[#765341]">Total users: {users.length}</p>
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
              >
                Email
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
            {users.map((user) => (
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
            {users.length === 0 && (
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
    </>
  );
}

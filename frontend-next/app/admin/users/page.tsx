import { getAdminUsers, requireAdmin } from "@/server/admin.ts";
import { UsersTable } from "@/app/admin/users/UsersTable.tsx";

export default async function UsersPage() {
  await requireAdmin();
  const users = getAdminUsers();
  return (
    <>
      <h1 className="text-3xl font-semibold">Users</h1>
      <p className="mt-2 text-sm text-[#765341]">Total users: {users.length}</p>
      <UsersTable users={users} />
    </>
  );
}

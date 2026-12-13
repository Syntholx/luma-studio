import { current } from "@/server/accounts.ts";
import { getAdminSummary } from "@/server/admin.ts";

export async function GET(req: Request) {
  const account = await current(req);
  if (!account) {
    return new Response(null, { status: 401 });
  }
  if (!account.IsAdmin) {
    return new Response(null, { status: 403 });
  }
  const result = getAdminSummary();

  return Response.json(result, { status: 200 });
}

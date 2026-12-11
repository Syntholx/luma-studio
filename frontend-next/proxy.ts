import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
export function proxy(request: NextRequest) {
  const hosts = process.env.AllowedHosts?.toLowerCase().split(";");
  const host = request.headers.get("host")?.split(":")[0].toLowerCase() ?? "";
  if (hosts && !hosts.includes("*") && !hosts.includes(host))
    return new NextResponse(null, { status: 400 });
  if (
    process.env.NODE_ENV !== "production" ||
    request.nextUrl.pathname.startsWith("/api/")
  )
    return NextResponse.next();
  const nonce = randomBytes(16).toString("base64");
  const policy = `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`;
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|favicon.svg).*)"],
};

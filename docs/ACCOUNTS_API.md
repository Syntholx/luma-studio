# Luma accounts — API v1

Accounts with a valid session can save an address and view their own order history. Guest checkout remains available. Use fictional details and a password not used anywhere else.

| Method and path | Request | Success |
| --- | --- | --- |
| POST /api/auth/register | JSON `{ "email": "user@example.test", "password": "only-a-demo-password" }` | 201 + account and session cookie |
| POST /api/auth/login | Same JSON fields | 200 + account and fresh session cookie |
| GET /api/account/orders | No body | 200 + orders for the signed-in account |
| GET /api/account/address | No body | 200 + address or 204 |
| PUT /api/account/address | JSON with streetAddress, postalCode, city | 200 + saved address |
| GET /api/auth/me | No body | 200 + account, or 401 if signed out |
| POST /api/auth/logout | No body; header `X-Luma-Action: logout` | 204; revokes the current session and clears its cookie |

Account responses include `id` and `email` (strings) and `isAdmin` (boolean). Registration always assigns `false`. The server checks privileges from the current session. Password
confirmation belongs to the UI, not to the request. Registration trims and
lowercases the email; fictional domains must end in .test, .invalid or .example.
Password length is 12–128 characters, not all whitespace; do not trim it.

Errors are Problem Details: check the status and `code`. Registration
`400 validation_failed` may have `errors.email` and/or `errors.password` arrays.
`409 email_taken` means the email is already registered. Login failure is
`401 invalid_credentials` regardless of whether an account exists. Session
lookup uses `401 not_authenticated`. Rate limiting returns
`429 rate_limited` with Retry-After (5 combined register/login attempts per
minute per IP on one instance). A full store returns `503 account_limit`.
Other malformed requests or server failures can use generic Problem Details.

Use same-origin requests. The browser handles the Secure, HttpOnly, SameSite=Strict
cookie; do not read or copy it to localStorage. Auth responses use no-store.
Sessions expire after 8 hours and are revocable; each account can retain up to 5
sessions. Successful authentication rotates the current cookie. Passwords use
the ASP.NET Core Identity V3 PBKDF2 hash format; SQLite stores hashes, not passwords or
raw session tokens.

Account routes are enabled outside production. Production requires
`Accounts__Enabled=true`. Local storage defaults to `frontend-next/data/accounts.db`
when Next.js runs from `frontend-next/`. `Accounts__DatabasePath` overrides it.
Before public enablement, configure a persistent writable path and verify HTTPS,
proxy/rate-limit behavior and account retention. Accounts are capped at 500;
this version does not automatically erase account records.

SQLite stores accounts, sessions and addresses in `Accounts`, `Sessions` and `Addresses`. The server migrates the former `DemoAccounts`, `DemoSessions` and `DemoAddresses` tables on startup. See the [migration guide](../deploy/README.md#sqlite-migration-for-v110).

The server uses the session to determine order ownership. Guest orders remain separate even if their email matches an account. See [order history](ORDERS_API.md#account-history).

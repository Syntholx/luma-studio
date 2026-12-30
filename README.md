# Luma Studio

A responsive jewellery storefront built with React, TypeScript and Tailwind CSS, with storefront pages and API routes served by Next.js. This is a learning project with a working demo checkout, not a real shop.

[Open the live demo](https://luma.szymon-michalek.dev/)

## What to try

- Browse the collection, search by name, and filter or sort the catalogue.
- See recent public updates on the [What's new page](https://luma.szymon-michalek.dev/changelog).
- Select a product variant and quantity. Unavailable variants cannot be purchased.
- Add items to the cart, change quantities and reload the page. The cart is saved in the browser.
- Place a guest order in EUR using fictional details, such as `user@example.test`. Choose a pickup point (e.g. `ABC123`) or courier delivery. No real payments or fulfilment take place.
- [Create an account](https://luma.szymon-michalek.dev/register) with a fictional email address and a password unique to this demo. Sign in, place an order and open **My Account** to see your orders from the past 24 hours in the live v1.2.0 demo, including items, sizes, quantities and totals. Guest orders stay separate even if you enter the same email address.
- In **My Account**, enter a fictional street address, postal code and city, then select **Save address**. The summary updates each time you save. The address persists after refresh.

The API validates the order and calculates prices and delivery. The checkout clears the cart only after a confirmed success. When a request has an uncertain outcome, retrying in the same checkout view reuses the order data and idempotency key.

## Product roadmap

**v1.3.0 in development** — the following change is on `main` and awaits deployment.

- [x] [Keep order history for 30 days and retry keys for 24 hours](https://github.com/Syntholx/luma-studio/issues/18) ([PR #78](https://github.com/Syntholx/luma-studio/pull/78)).

**Live release — [v1.2.0](https://github.com/Syntholx/luma-studio/releases/tag/v1.2.0), 22 December 2026.**

- [x] [Check access and expiration before returning order details](https://github.com/Syntholx/luma-studio/issues/14) ([PR #75](https://github.com/Syntholx/luma-studio/pull/75)).
- [x] [Open order details from account history](https://github.com/Syntholx/luma-studio/issues/15) ([PR #75](https://github.com/Syntholx/luma-studio/pull/75)).
- [x] [Review guest and customer orders and preserve the admin table view](https://github.com/Syntholx/luma-studio/issues/16) ([PR #76](https://github.com/Syntholx/luma-studio/pull/76)).
- [x] [Print an order confirmation or save it as a PDF](https://github.com/Syntholx/luma-studio/issues/17) ([PR #77](https://github.com/Syntholx/luma-studio/pull/77)).

**[v1.1.0](https://github.com/Syntholx/luma-studio/releases/tag/v1.1.0), 19 December 2026.** The [v1.0.0 baseline](https://github.com/Syntholx/luma-studio/tree/v1.0.0) introduced customer accounts, saved addresses, printable order history and the read-only admin panel.

- [x] [Filter users by role and email](https://github.com/Syntholx/luma-studio/issues/69) ([PR #9](https://github.com/Syntholx/luma-studio/pull/9)).
- [x] [Find orders by order number](https://github.com/Syntholx/luma-studio/issues/10) ([PR #68](https://github.com/Syntholx/luma-studio/pull/68)).
- [x] [Sort orders by date or total](https://github.com/Syntholx/luma-studio/issues/11) ([PR #70](https://github.com/Syntholx/luma-studio/pull/70)).
- [x] [Sort users by email](https://github.com/Syntholx/luma-studio/issues/12) ([PR #72](https://github.com/Syntholx/luma-studio/pull/72)).
- [x] [Paginate both tables while preserving filters and sorting](https://github.com/Syntholx/luma-studio/issues/13) ([PR #73](https://github.com/Syntholx/luma-studio/pull/73)).
- [x] [Separate demo mode from store logic, migrate SQLite tables and introduce annual order numbers](https://github.com/Syntholx/luma-studio/issues/71) ([PR #74](https://github.com/Syntholx/luma-studio/pull/74)).

In v1.1.0, customers see an annual order number such as `2026-000001` at checkout, in their history and on printouts. Administrators can search for the full number or part of it. Older `DEMO-` numbers still work while the orders remain active. See the [numbering rules](docs/ORDERS_API.md#order-numbers).

| Target | Planned features |
| --- | --- |
| v1.3.0 | Purchase snapshots, fulfilment status and demo tracking |
| v1.4.0 | Customer profiles, multiple addresses and account security |
| v1.5.0 | Wishlists, product discovery and image galleries |
| v1.6.0 | Product catalogue management and image uploads |
| v1.7.0 | Variant inventory and reordering |
| v1.8.0 | Discounts, returns, notifications and demo documents |
| v1.9.0 | Sales charts and admin analytics |
| v2.0.0 | Performance, accessibility, SEO and English, Dutch and Polish storefronts |

Follow the [milestones](https://github.com/Syntholx/luma-studio/milestones) for development progress. We merge completed features into `main` and mark them `awaiting release`. Each milestone gets a changelog, a Git tag and a GitHub Release for the deployed commit. We apply `deployed` after verifying the live demo. Urgent fixes can ship separately as patches.

## Architecture and current status

- **Frontend:** React, TypeScript, Tailwind CSS and Next.js App Router. Includes catalogue loading, error and empty states, image fallbacks and responsive controls.
- **Backend:** Node.js 24, Next.js Route Handlers, Prisma and SQLite. See the [retention policy on main](docs/ORDERS_API.md#scope-and-retention). The public demo runs on a VPS behind Caddy with Docker Compose.
- **Accounts:** Registration, sign-in, session restoration and sign-out are live on the public storefront. The API uses the signed-in session to determine which orders appear in the account history. Saved addresses are scoped to the signed-in account in SQLite.

## Repository map

| Path | What lives here |
| --- | --- |
| `frontend-next/app/` | Next.js pages, layouts and route handlers under `app/api/` |
| `frontend-next/components/`, `hooks/` and `services/` | Storefront UI, React state and browser calls to the API |
| `frontend-next/lib/` | Cart calculations, delivery options and price formatting |
| `frontend-next/types/` | Shared TypeScript types for products and orders |
| `frontend-next/server/` | Server-side session checks, catalogue, order pricing and database access |
| `frontend-next/prisma/` | SQLite schema for the generated Prisma client |
| `frontend-next/tests/` | Component tests, fixtures and the HTTP integration test |
| `frontend-next/public/` and `assets/source-images/` | Images served by the shop and their source artwork |
| `docs/` and `deploy/` | API contracts, Docker images, Caddy and production deployment instructions |

For example, the saved address page starts at `frontend-next/app/(store)/account/address/page.tsx`. Its component calls `services/account-address.ts`. The request reaches `app/api/account/address/route.ts`, which delegates to `server/accounts.ts`. All three relative paths are inside `frontend-next/`.

## Run locally

Requires Node.js 24 and npm. From the repository root:

```sh
cd frontend-next
npm ci
npm run dev
```

Open the localhost URL printed by Next.js. The storefront and API share a port. Set `Accounts__DatabasePath` and `Orders__DatabasePath` in an untracked `.env.local` to reuse existing local databases.

## Store configuration

The public site is a demonstration store. Use fictional data. With `DEMO_MODE` unset or set to `true`, the storefront displays a notice above the navigation and checkout simulates purchases. Set `DEMO_MODE=false` in `frontend-next/.env.local` and restart the server to test unavailable checkout. The banner disappears and order submission returns HTTP 503. Neither setting enables real payments or shipping.

Before opening an existing database with this branch, follow the [order migration guide](deploy/README.md#order-migration-for-v130).

## Checks and documentation

```sh
cd frontend-next
npm test
npm run build
npm run test:http
```

Frontend tests use Vitest and Testing Library. API tests cover catalogue responses, concurrent checkouts, annual counters, migration, key expiry, retries, legacy confirmations and account sessions with isolated test databases.

- [Catalogue API](docs/API.md)
- [Order API contract](docs/ORDERS_API.md)
- [Account API contract](docs/ACCOUNTS_API.md)
- [Deployment notes](deploy/README.md)

## My contribution

I built and iterated on the React storefront, cart and checkout as part of a guided frontend course, with AI-assisted feedback and examples. I implemented frontend changes and tests; the API, deployment setup, product images and some tests and UI changes were prepared with AI assistance.

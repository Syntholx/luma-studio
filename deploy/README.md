# Luma Studio demo deployment

The [public demo](https://luma.szymon-michalek.dev/) supports guest orders only, with no real payment or fulfilment. The changelog was deployed on 30 November 2026 in frontend release `4f78ecb`.

## Architecture

- The existing TSM Caddy gateway owns ports 80 and 443 and terminates HTTPS. The Luma host block in `edge-luma.caddy` proxies to `luma-web:8080` on `tsm-demo_proxy`.
- Luma runs as its own Compose project under `/opt/luma-demo/deploy`. Neither Luma service publishes a host port. The web service serves the SPA and proxies `/api` to the unique alias `luma-catalog-api` on Luma's private backend network.
- The backend uses subnet `172.30.22.0/24`. The API trusts the web proxy at `172.30.22.2` for client IP handling. Guest orders use the persistent `order-data` volume; do not remove it during releases.
- Account features are enabled for local development and frontend tests. The public web image is built without `VITE_ACCOUNTS_ENABLED=true`, and the production API leaves `Accounts__Enabled` disabled. Do not enable either as part of a routine deployment.

## Web-only releases

Build from the intended Git commit in a separate staging directory on the VPS and tag the image with the release identifier. Before changing the active tag, save the currently running image ID under a rollback tag.

```sh
sudo docker build -f deploy/Dockerfile.web -t "luma-demo-web:$release" .
```

Run the build from the staged repository root with `release` set to the intended tag. Then, from `/opt/luma-demo/deploy`:

```sh
previous=$(sudo docker inspect luma-demo-web-1 --format '{{.Image}}') &&
sudo docker image tag "$previous" "luma-demo-web:before-$release" &&
sudo docker image tag "luma-demo-web:$release" luma-demo-web:local &&
sudo docker compose up -d --no-deps --no-build --pull never web
```

The release commands leave Luma's API, order volume and the TSM stack untouched. To roll back, retag the saved image as `luma-demo-web:local` and repeat the same web-only Compose command.

## Verify the release

- Check the homepage, product routes and `/changelog` over HTTPS, including a direct refresh on each SPA route.
- Confirm `/api/products` returns JSON; check that assets have the correct content type and missing assets and unknown API endpoints return 404 rather than the SPA shell.
- Check the cart and guest checkout with fictional details. Confirm the public UI does not show account controls or request `/api/auth/me`.
- If the edge gateway was changed, also verify the TSM domain.

## Gateway changes

Routine Luma releases do not change the gateway. If a gateway change is needed, back up the active configuration and running image, preserve the TSM host block and global settings, and validate the candidate Caddyfile before reloading. Keep the matching source and image for a future container recreation; copying a file into a running container alone is not a durable release. Do not restart TSM API or SQL or remove certificate volumes.

See the [order API contract](../docs/ORDERS_API.md) and [account API contract](../docs/ACCOUNTS_API.md) for backend behavior.

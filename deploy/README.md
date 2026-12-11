# Luma deployment

The public gateway sends HTTPS traffic to the Luma Caddy service on port 8080. Caddy forwards requests to the private Next.js service. Only Caddy sets the trusted client IP header. The app serves the storefront, session endpoints and checkout.

Build both images from the same commit using `docker compose -f deploy/compose.yaml build`. The app image runs the production build and HTTP tests with temporary databases. Keep the existing Compose project name, account feature flag, SQLite paths and named order-data volume. Back up the databases before switching, record the previous image IDs and retain both images for rollback.

Recreate the two Luma services together. Check the home page and assets, a direct account-page refresh, the anonymous account response and guest checkout. Compare database counts before and after the switch. Roll back by restoring the previous Compose configuration and image tags and recreating the two services with the same volume.

import express, { type ErrorRequestHandler } from "express";
import { products } from "./catalog.ts";
import { accountsApi } from "./accounts.ts";
import { ordersApi } from "./orders.ts";
import { problem } from "./http.ts";

const app = express();
app.disable("x-powered-by");
const allowedHosts = process.env.AllowedHosts?.split(";").map((host) =>
  host.toLowerCase(),
);
app.use((req, res, next) => {
  if (
    allowedHosts?.length &&
    !allowedHosts.includes("*") &&
    !allowedHosts.includes(req.hostname?.toLowerCase() ?? "")
  )
    return res.sendStatus(400);
  next();
});
app.set("trust proxy", process.env.Orders__KnownProxy || "loopback");
app.use(["/api/auth", "/api/account", "/api/orders"], (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json({ limit: "16kb" }));
app.get("/health", (_req, res) => res.json({ status: "Ok" }));
app.get("/api/products", (_req, res) => res.json(products));
app.get("/api/products/:slug", (req, res) => {
  const product = products.find((product) => product.slug === req.params.slug);
  return product
    ? res.json(product)
    : res
        .status(404)
        .type("application/problem+json")
        .json({ status: 404, title: "Product not found" });
});
app.all(["/api/products", "/api/products/:slug"], (_req, res) =>
  res.set("Allow", "GET, HEAD").sendStatus(405),
);
app.all("/api/orders", (req, res, next) =>
  req.method === "POST" ? next() : res.sendStatus(405),
);
const accountsEnabled =
  process.env.NODE_ENV !== "production" ||
  process.env.Accounts__Enabled?.toLowerCase() === "true";
if (accountsEnabled) accountsApi(app);
ordersApi(app, accountsEnabled);
const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = Number(err.status) || 500;
  problem(
    res,
    status,
    status === 500 ? "server_error" : "invalid_request",
    status === 500 ? "Server error." : "Invalid request.",
  );
};
app.use(onError);
const port = Number(process.env.PORT ?? 5180);
const host = process.env.HOST ?? "127.0.0.1";
export const server = app
  .listen(port, host, () =>
    console.log("Luma Express listening on " + host + ":" + port),
  )
  .on("error", (err) => {
    console.error(err.message);
    process.exit(1);
  });

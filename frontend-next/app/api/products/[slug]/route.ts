import { products } from "@/server/catalog";
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/products/[slug]">,
) {
  const { slug } = await ctx.params;
  const product = products.find((item) => item.slug === slug);
  return product
    ? Response.json(product)
    : Response.json(
        { status: 404, title: "Product not found" },
        {
          status: 404,
          headers: { "Content-Type": "application/problem+json" },
        },
      );
}

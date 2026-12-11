import { products } from "@/server/catalog";
export function GET() {
  return Response.json(products);
}

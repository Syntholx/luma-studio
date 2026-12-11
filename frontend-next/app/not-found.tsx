import Link from "next/link";
export default function NotFound() {
  return (
    <section className="py-12">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <Link href="/">Back to home</Link>
    </section>
  );
}

import "./styles.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Luma Studio",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#faf7f2] text-[#29241f] font-sans leading-[1.6]">
        {children}
      </body>
    </html>
  );
}

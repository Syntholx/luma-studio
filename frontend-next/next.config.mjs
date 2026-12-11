export default {
  poweredByHeader: false,
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  async redirects() {
    return [
      { source: "/koszyk", destination: "/cart", permanent: false },
      { source: "/zamowienie", destination: "/checkout", permanent: false },
      {
        source: "/produkty/naszyjnik-sol",
        destination: "/products/sol-necklace",
        permanent: false,
      },
      {
        source: "/produkty/bransoletka-aura",
        destination: "/products/aura-bracelet",
        permanent: false,
      },
      {
        source: "/produkty/kolczyki-luna",
        destination: "/products/luna-earrings",
        permanent: false,
      },
      {
        source: "/produkty/:slug",
        destination: "/products/:slug",
        permanent: false,
      },
    ];
  },
};

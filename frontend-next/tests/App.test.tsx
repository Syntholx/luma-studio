import { expect, test, vi } from "vitest";
import { render, act, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "./storefront-fixture";
import { afterEach } from "vitest";
import { StrictMode } from "react";
import { products } from "./fixtures/products";
import userEvent from "@testing-library/user-event";
import { getCurrentAccount } from "../services/auth";
import { logoutAccount } from "../services/auth";
vi.mock("../services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/auth")>();

  return {
    ...actual,
    getCurrentAccount: vi.fn().mockResolvedValue(null),
    logoutAccount: vi.fn().mockResolvedValue(undefined),
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test("aborts the request when App unmounts", () => {
  const pendingResponse = new Promise<Response>(() => {});
  const fetchMock = vi.fn<typeof fetch>().mockReturnValue(pendingResponse);
  vi.stubGlobal("fetch", fetchMock);
  const { unmount } = render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const signal = fetchMock.mock.calls[0]?.[1]?.signal;
  expect(signal).toBeInstanceOf(AbortSignal);
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
});

test("ignores an older catalogue response", async () => {
  let finishFirst!: (response: Response) => void;
  let finishSecond!: (response: Response) => void;
  const firstResponse = new Promise<Response>((resolve) => {
    finishFirst = resolve;
  });
  const secondResponse = new Promise<Response>((resolve) => {
    finishSecond = resolve;
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockReturnValueOnce(firstResponse)
    .mockReturnValueOnce(secondResponse);

  vi.stubGlobal("fetch", fetchMock);
  render(
    <StrictMode>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </StrictMode>,
  );
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await act(async () => {
    finishSecond(
      new Response(
        JSON.stringify([{ ...products[0], name: "Nowszy produkt" }]),
      ),
    );
  });
  expect(
    screen.getByRole("heading", { name: "Nowszy produkt" }),
  ).toBeInTheDocument();
  await act(async () => {
    finishFirst(
      new Response(
        JSON.stringify([{ ...products[0], name: "Starszy produkt" }]),
      ),
    );
  });
  expect(
    screen.getByRole("heading", { name: "Nowszy produkt" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Starszy produkt" }),
  ).not.toBeInTheDocument();
});
test("ignores a stale catalogue error", async () => {
  let firstFinish!: (response: Response) => void;
  let secondFinish!: (response: Response) => void;
  const firstResponse = new Promise<Response>((resolve) => {
    firstFinish = resolve;
  });
  const secondResponse = new Promise<Response>((resolve) => {
    secondFinish = resolve;
  });

  const fetchMock = vi
    .fn<typeof fetch>()
    .mockReturnValueOnce(firstResponse)
    .mockReturnValueOnce(secondResponse);
  vi.stubGlobal("fetch", fetchMock);
  render(
    <StrictMode>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </StrictMode>,
  );
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await act(async () => {
    secondFinish(
      new Response(
        JSON.stringify([{ ...products[0], name: "Nowszy produkt" }]),
      ),
    );
  });
  expect(
    screen.getByRole("heading", { name: "Nowszy produkt" }),
  ).toBeInTheDocument();
  await act(async () => {
    firstFinish(new Response(null, { status: 500 }));
  });

  expect(
    screen.getByRole("heading", { name: "Nowszy produkt" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Could not load the catalogue. Please try again."),
  ).not.toBeInTheDocument();
});

test("keeps the newer loading state", async () => {
  let firstFinish!: (response: Response) => void;
  let secondFinish!: (response: Response) => void;
  const firstResponse = new Promise<Response>((resolve) => {
    firstFinish = resolve;
  });
  const secondResponse = new Promise<Response>((resolve) => {
    secondFinish = resolve;
  });

  const fetchMock = vi
    .fn<typeof fetch>()
    .mockReturnValueOnce(firstResponse)
    .mockReturnValueOnce(secondResponse);
  vi.stubGlobal("fetch", fetchMock);
  render(
    <StrictMode>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </StrictMode>,
  );
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await act(async () => {
    firstFinish(
      new Response(
        JSON.stringify([{ ...products[0], name: "Starsza odpowiedź" }]),
      ),
    );
  });
  expect(screen.getByText("Loading the catalogue…")).toBeInTheDocument();
  await act(async () => {
    secondFinish(
      new Response(
        JSON.stringify([{ ...products[0], name: "Nowsza odpowiedź" }]),
      ),
    );
  });
  expect(
    screen.getByRole("heading", { name: "Nowsza odpowiedź" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Loading the catalogue…")).not.toBeInTheDocument();
});

test("retries loading after an error", async () => {
  let firstFinish!: (response: Response) => void;
  let secondFinish!: (response: Response) => void;
  const firstResponse = new Promise<Response>((resolve) => {
    firstFinish = resolve;
  });
  const secondResponse = new Promise<Response>((resolve) => {
    secondFinish = resolve;
  });

  const fetchMock = vi
    .fn<typeof fetch>()
    .mockReturnValueOnce(firstResponse)
    .mockReturnValueOnce(secondResponse);
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );

  await act(async () => {
    firstFinish(new Response(null, { status: 500 }));
  });
  const retryButton = await screen.findByRole("button", {
    name: "Try again",
  });
  const user = userEvent.setup();
  await user.click(retryButton);
  expect(screen.getByText("Loading the catalogue…")).toBeInTheDocument();
  expect(
    screen.queryByText("Could not load the catalogue. Please try again."),
  ).not.toBeInTheDocument();
  await act(async () => {
    secondFinish(
      new Response(
        JSON.stringify([{ ...products[0], name: "Nowsza odpowiedź" }]),
      ),
    );
  });
  expect(
    screen.getByRole("heading", { name: "Nowsza odpowiedź" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Could not load the catalogue. Please try again."),
  ).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("shows an empty catalogue message and hides controls", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify([])));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText(
      "The collection is empty. Please check back later.",
    ),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("Search products")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Category")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Sort by")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Filters & sort" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Reset filters" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "The collection" }),
  ).toBeInTheDocument();
});
test("keeps controls available when search finds no products", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Aura Bracelet" });
  expect(
    screen.queryByRole("searchbox", { name: "Search products" }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Search/ }));
  const searchInput = screen.getByRole("searchbox", {
    name: "Search products",
  });
  await user.type(searchInput, "nieistniejacyprodukt");

  expect(screen.queryByText("No matching products.")).toBeInTheDocument();
  expect(screen.queryByLabelText("Search products")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Filters & sort" }));
  expect(screen.getByLabelText("Category")).toBeInTheDocument();
  expect(screen.getByLabelText("Sort by")).toBeInTheDocument();
  expect(
    screen.queryByText("The collection is empty. Please check back later."),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(searchInput).toHaveValue("");
  expect(
    screen.getByRole("heading", { name: "Aura Bracelet" }),
  ).toBeInTheDocument();
});

test("opens the product from a legacy Polish link", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify(products))),
  );
  render(
    <MemoryRouter initialEntries={["/produkty/bransoletka-aura"]}>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "Aura Bracelet" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Aura Bracelet" })).toHaveProperty(
    "tagName",
    "H1",
  );
});

test("merges repeated additions of the same variant", async () => {
  localStorage.clear();
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));

  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/products/aura-bracelet"]}>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Cart (0)" })).toBeInTheDocument();
  const user = userEvent.setup();
  const sizeSelect = await screen.findByLabelText("Size");
  await user.selectOptions(sizeSelect, "202");
  await user.click(screen.getByRole("button", { name: "Increase quantity" }));
  await user.click(screen.getByRole("button", { name: "Increase quantity" }));
  await user.click(screen.getByRole("button", { name: "Add to cart" }));
  expect(screen.getByText("Added to cart: 3")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Decrease quantity" }));
  await user.click(screen.getByRole("button", { name: "Add to cart" }));
  expect(screen.getByText("Added to cart: 2")).toBeInTheDocument();
  await user.click(screen.getByRole("link", { name: "Cart (5)" }));
  expect(screen.getByRole("heading", { name: "Cart" })).toBeInTheDocument();
  expect(screen.getByText("Size: M · Quantity: 5")).toBeInTheDocument();
  expect(screen.getByText("Total quantity: 5")).toBeInTheDocument();
  expect(screen.getByText(/Total:\s*€\s*472\.50/)).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: "Aura Bracelet" })).toHaveLength(
    1,
  );
});

test("hides an unavailable product and restores it after reset", async () => {
  const catalogWithUnavailableAura = products.map((product) => {
    if (product.id !== 1) {
      return product;
    }

    return {
      ...product,
      variants: product.variants.map((variant) => ({
        ...variant,
        isAvailable: false,
      })),
    };
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(JSON.stringify(catalogWithUnavailableAura)),
    );

  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  expect(
    await screen.findByRole("heading", { name: "Aura Bracelet" }),
  ).toBeInTheDocument();
  const filtersButton = screen.getByRole("button", { name: "Filters & sort" });
  expect(
    screen.queryByLabelText("Available products only"),
  ).not.toBeInTheDocument();
  await user.click(filtersButton);
  expect(screen.getByLabelText("Available products only")).not.toBeChecked();
  expect(screen.getByText("Product unavailable")).toBeInTheDocument();
  await user.click(
    screen.getByRole("checkbox", { name: "Available products only" }),
  );
  expect(
    screen.getByRole("checkbox", { name: "Available products only" }),
  ).toBeChecked();
  expect(
    screen.queryByRole("heading", { name: "Aura Bracelet" }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Product unavailable")).not.toBeInTheDocument();
  await user.click(filtersButton);
  expect(
    screen.queryByLabelText("Available products only"),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Aura Bracelet" }),
  ).not.toBeInTheDocument();
  await user.click(filtersButton);
  expect(screen.getByLabelText("Available products only")).toBeChecked();
  expect(
    screen.getByRole("heading", { name: "Sol Necklace" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reset filters" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(screen.getByLabelText("Available products only")).not.toBeChecked();
  expect(
    screen.getByRole("heading", { name: "Aura Bracelet" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Product unavailable")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Reset filters" }),
  ).not.toBeInTheDocument();
});

test("shows signed-in status when the session returns an account", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const accountLink = await screen.findByRole("link", { name: "Account" });
  expect(accountLink).toHaveAttribute("href", "/account");
});

test("sign in accout", async () => {
  vi.mocked(getCurrentAccount);
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const signInLink = await screen.findByRole("link", { name: "Sign in" });
  expect(signInLink).toHaveAttribute("href", "/login");
});

test("logout account", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });

  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );

  const signOut = await screen.findByRole("button", { name: "Sign out" });
  const user = userEvent.setup();
  await user.click(signOut);
  const SignInLink = await screen.findByRole("link", { name: "Sign in" });
  expect(signOut).not.toBeInTheDocument();
  expect(SignInLink).toHaveAttribute("href", "/login");
  expect(logoutAccount).toBeCalledTimes(1);
});
test("logout acount with errors", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });

  vi.mocked(logoutAccount).mockRejectedValueOnce(new Error("Network error"));
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  const signOut = await screen.findByRole("button", { name: "Sign out" });
  await user.click(signOut);
  const header = screen.getByRole("banner");
  expect(await within(header).findByRole("alert")).toHaveTextContent(
    "Could not sign out. Try again.",
  );
  expect(signOut).toBeEnabled();
  expect(signOut).toBeInTheDocument();
  const SignInLink = await screen.queryByRole("link", { name: "Sign in" });
  expect(SignInLink).not.toBeInTheDocument();
});

test("shows the account page when signed in", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/account"]}>
      <App></App>
    </MemoryRouter>,
  );

  expect(
    await screen.findByRole("heading", { name: "My Account" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Email address:")).toBeInTheDocument();
  expect(
    await screen.findByText("luma-register-check@example.test"),
  ).toBeInTheDocument();
});

test("redirects guests from the account page to sign-in", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce(null);
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/account"]}>
      <App></App>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "Sign in" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "My Account" }),
  ).not.toBeInTheDocument();
});

test("errors when the accountpage fails to load", async () => {
  vi.mocked(getCurrentAccount).mockRejectedValueOnce(
    new Error("Network error"),
  );
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/account"]}>
      <App></App>
    </MemoryRouter>,
  );
  const main = screen.getByRole("main");
  expect(await within(main).findByRole("alert")).toHaveTextContent(
    "Could not check your session.",
  );
  expect(
    screen.queryByRole("heading", { name: "Sign in" }),
  ).not.toBeInTheDocument();
  expect(
    within(screen.getByRole("banner")).queryByRole("alert"),
  ).not.toBeInTheDocument();
});
test("shows the admin panel link to administrators", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: true,
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/account"]}>
      <App></App>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: "Admin panel" }),
  ).toBeInTheDocument();
});

test("hides the admin panel link from regular users", async () => {
  vi.mocked(getCurrentAccount).mockResolvedValueOnce({
    id: "account-1",
    email: "luma-register-check@example.test",
    isAdmin: false,
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(products)));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/account"]}>
      <App></App>
    </MemoryRouter>,
  );
  await screen.findByRole("link", { name: "Account" });
  expect(
    screen.queryByRole("link", { name: "Admin panel" }),
  ).not.toBeInTheDocument();
});

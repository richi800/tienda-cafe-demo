import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CART_NOTICES } from "@/components/CartNotice";
import type { Cart } from "@/domain/cart";

import { CartContent } from "./cart-content";
import CartPage, { metadata } from "./page";

// El repositorio del carrito lee cookies y llama a Shopify; aquí se simula su respuesta.
const cartData = vi.hoisted(() => ({
  getCart: vi.fn<() => Promise<Cart | null>>(),
  isCartEnabled: vi.fn<() => boolean>(),
}));
vi.mock("@/data/cart", () => cartData);

// Las acciones del servidor solo se pasan por props; no se ejecutan en estas pruebas.
vi.mock("@/app/cart-actions", () => ({
  updateCartLineAction: vi.fn(),
  removeCartLineAction: vi.fn(),
}));

const cart: Cart = {
  id: "gid://shopify/Cart/1",
  lines: [
    {
      id: "linea-1",
      quantity: 1,
      variantId: "gid://shopify/ProductVariant/1",
      productHandle: "espresso-veracruz",
      productTitle: "Espresso Veracruz",
      variantTitle: "",
      unitPrice: { amount: "240.00", currencyCode: "MXN" },
      totalPrice: { amount: "240.00", currencyCode: "MXN" },
    },
  ],
  totalQuantity: 1,
  subtotal: { amount: "240.00", currencyCode: "MXN" },
  checkoutUrl: "https://tienda.example/cart/c/1",
};

const renderContent = async () => renderToStaticMarkup(await CartContent());

beforeEach(() => {
  cartData.isCartEnabled.mockReturnValue(true);
  cartData.getCart.mockResolvedValue(null);
});

describe("página del carrito", () => {
  it("se titula Carrito y no se indexa", () => {
    expect(metadata.title).toBe("Carrito | Café Ladera");
    expect(metadata.robots).toMatchObject({ index: false });
  });

  it("pinta el título, la ruta y el esqueleto mientras llega el carrito", () => {
    const html = renderToStaticMarkup(<CartPage />);

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(/<h1 id="carrito-titulo" tabindex="-1"[^>]*>Tu carrito<\/h1>/);
    expect(html).toMatch(/<span aria-current="page"[^>]*>Carrito<\/span>/);
    expect(html).toContain('role="status"');
    expect(html).toContain("Cargando carrito");
  });

  it("sin Shopify explica que la compra no está disponible y no lee el carrito", async () => {
    cartData.isCartEnabled.mockReturnValue(false);

    const html = await renderContent();

    expect(html).toContain(CART_NOTICES.disabled.title);
    expect(cartData.getCart).not.toHaveBeenCalled();
  });

  it("sin carrito muestra el carrito vacío", async () => {
    const html = await renderContent();

    expect(html).toContain(CART_NOTICES.empty.title);
    expect(html).toContain("Seguir comprando");
  });

  it("con un carrito sin líneas también muestra el carrito vacío", async () => {
    cartData.getCart.mockResolvedValue({ ...cart, lines: [], totalQuantity: 0 });

    expect(await renderContent()).toContain(CART_NOTICES.empty.title);
  });

  it("con productos muestra las líneas y el botón Pagar", async () => {
    cartData.getCart.mockResolvedValue(cart);

    const html = await renderContent();

    expect(html).toContain("Espresso Veracruz");
    expect(html).toMatch(/<a href="https:\/\/tienda.example\/cart\/c\/1"[^>]*>Pagar<\/a>/);
    expect(html).not.toContain(CART_NOTICES.empty.title);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { Cart, CartLine } from "@/domain/cart";

import { CHECKOUT_NOTE, CHECKOUT_NOTE_ID } from "./CartSummary";
import { CartView } from "./CartView";
import type { CartAction } from "./use-cart-action";

const action = vi.fn<CartAction>(async () => ({ status: "idle" }));

const line: CartLine = {
  id: "linea-1",
  quantity: 2,
  variantId: "gid://shopify/ProductVariant/1",
  productHandle: "espresso-veracruz",
  productTitle: "Espresso Veracruz",
  variantTitle: "",
  image: { src: "/imagenes/productos/cafe-lata-tueste-oscuro.webp", alt: "Lata", width: 1200, height: 1200 },
  unitPrice: { amount: "240.00", currencyCode: "MXN" },
  totalPrice: { amount: "480.00", currencyCode: "MXN" },
};

const cart: Cart = {
  id: "gid://shopify/Cart/1",
  lines: [
    line,
    {
      ...line,
      id: "linea-2",
      quantity: 1,
      productHandle: "cafe-de-altura-chiapas",
      productTitle: "Café de altura Chiapas",
      variantTitle: "Molido",
      image: undefined,
      unitPrice: { amount: "220.00", currencyCode: "MXN" },
      totalPrice: { amount: "220.00", currencyCode: "MXN" },
    },
  ],
  totalQuantity: 3,
  subtotal: { amount: "700.00", currencyCode: "MXN" },
  checkoutUrl: "https://tienda.example/cart/c/1",
};

const render = () =>
  renderToStaticMarkup(<CartView cart={cart} updateAction={action} removeAction={action} />);

describe("CartView", () => {
  it("lista una línea por producto con el nombre enlazado a su ficha", () => {
    const html = render();

    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toMatch(/<h3[^>]*><a[^>]*href="\/productos\/espresso-veracruz"[^>]*>Espresso Veracruz<\/a><\/h3>/);
    expect(html).toContain('href="/productos/cafe-de-altura-chiapas"');
  });

  it("muestra la variante solo si existe", () => {
    const html = render();

    expect(html).toContain(">Molido</p>");
    expect(html.match(/<p class="text-sm text-ink-700">/g)).toHaveLength(3);
  });

  it("muestra el precio por pieza y el importe de cada línea", () => {
    const html = render();

    expect(html).toContain("Precio por pieza: </span>$240.00");
    expect(html).toContain("Importe: </span>$480.00");
    expect(html).toContain("Importe: </span>$220.00");
  });

  it("usa la foto decorativa si la hay y un fondo neutro si no", () => {
    const html = render();

    expect(html).toMatch(/<img alt=""[^>]*loading="lazy"/);
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).toContain('aria-hidden="true" class="size-full bg-neutral-100"');
  });

  it("incluye el selector de cantidad y el botón Quitar de cada línea", () => {
    const html = render();

    expect(html).toContain('aria-label="Cantidad de Espresso Veracruz"');
    expect(html).toContain('aria-label="Cantidad de Café de altura Chiapas"');
    expect(html.match(/Quitar <span class="sr-only">/g)).toHaveLength(2);
  });

  it("resume el subtotal y lleva a pagar al checkout de Shopify con su nota", () => {
    const html = render();

    expect(html).toContain("Subtotal (3 piezas)");
    expect(html).toContain("$700.00");
    expect(html).toMatch(
      new RegExp(
        `<a href="https://tienda.example/cart/c/1" aria-describedby="${CHECKOUT_NOTE_ID}"[^>]*bg-buy-700[^>]*>Pagar</a>`,
      ),
    );
    expect(html).toContain(CHECKOUT_NOTE);
    expect(html.match(/bg-buy-700/g)).toHaveLength(1);
  });

  it("ofrece seguir comprando", () => {
    expect(render()).toMatch(/<a[^>]*href="\/#cafe"[^>]*>Seguir comprando<\/a>/);
  });
});

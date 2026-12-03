import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CART_NOTICES, CartNotice } from "./CartNotice";
import { CartSkeleton } from "./CartSkeleton";

describe("CartNotice", () => {
  it.each(["empty", "disabled"] as const)("el aviso %s tiene título, texto y Seguir comprando", (kind) => {
    const html = renderToStaticMarkup(<CartNotice kind={kind} />);

    expect(html).toContain(`<h2 class="text-xl font-semibold tracking-tight text-ink-900">${CART_NOTICES[kind].title}</h2>`);
    expect(html).toContain(CART_NOTICES[kind].text);
    expect(html).toMatch(/<a[^>]*href="\/#cafe"[^>]*>Seguir comprando<\/a>/);
    expect(html).not.toContain("bg-buy-700");
  });
});

describe("CartSkeleton", () => {
  it("anuncia la carga y oculta los bloques decorativos", () => {
    const html = renderToStaticMarkup(<CartSkeleton />);

    expect(html).toMatch(/^<div aria-busy="true">/);
    expect(html).toContain('<p class="sr-only">Cargando carrito</p>');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).not.toMatch(/\$\d/);
  });
});

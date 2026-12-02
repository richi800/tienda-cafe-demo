import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductGridSkeleton } from "./ProductGridSkeleton";

describe("ProductGridSkeleton", () => {
  it("reserva tres tarjetas en la misma rejilla que ProductGrid", () => {
    const html = renderToStaticMarkup(<ProductGridSkeleton />);

    expect(html).toMatch(/^<ul aria-hidden="true" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"/);
    expect(html.match(/<li>/g)).toHaveLength(3);
  });

  it("acepta otro número de tarjetas", () => {
    const html = renderToStaticMarkup(<ProductGridSkeleton count={2} />);

    expect(html.match(/<li>/g)).toHaveLength(2);
  });

  it("reserva la proporción de la foto de la tarjeta y solo pulsa sin movimiento reducido", () => {
    const html = renderToStaticMarkup(<ProductGridSkeleton count={1} />);

    expect(html).toContain("aspect-product-compact");
    expect(html).toContain("md:aspect-product");
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).not.toMatch(/[^:]animate-pulse/);
  });

  it("no simula productos: no tiene textos, enlaces ni precios", () => {
    const html = renderToStaticMarkup(<ProductGridSkeleton count={1} />);

    // Cualquier texto visible aparecería justo después del cierre de una etiqueta.
    expect(html).not.toMatch(/>[^<]/);
    expect(html).not.toContain("<a");
  });
});

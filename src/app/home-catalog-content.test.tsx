import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { HOME_CATALOG_HEADINGS } from "@/components/home-catalog";

import { HomeCatalog, HomeCatalogFallback } from "./home-catalog-content";

// La caché de Next.js solo existe dentro del servidor de Next; en las pruebas no hace nada.
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

describe("estado de carga del catálogo de la portada", () => {
  const html = renderToStaticMarkup(<HomeCatalogFallback />);

  it("se marca como ocupado y lo anuncia a lectores de pantalla", () => {
    expect(html).toMatch(/^<div aria-busy="true"><p class="sr-only">Cargando productos<\/p>/);
  });

  it("pinta los banners con sus anclas para que los enlaces funcionen durante la carga", () => {
    for (const heading of HOME_CATALOG_HEADINGS) {
      expect(html).toContain(`<section id="${heading.id}"`);
      expect(html).toContain(`>${heading.title}</h2>`);
    }
  });

  it("no muestra productos ni el sub-header", () => {
    expect(html).not.toContain("<article");
    expect(html).not.toContain("/productos/");
    expect(html).not.toContain("Secciones del catálogo");
  });
});

describe("catálogo de la portada", () => {
  it("muestra el sub-header y las secciones con los productos del catálogo", async () => {
    const html = renderToStaticMarkup(await HomeCatalog());

    expect(html).toContain('aria-label="Secciones del catálogo"');
    for (const heading of HOME_CATALOG_HEADINGS) {
      expect(html).toContain(`<section id="${heading.id}"`);
    }
    expect(html).toContain('href="/productos/espresso-veracruz"');
    expect(html).not.toContain('aria-busy="true"');
  });
});

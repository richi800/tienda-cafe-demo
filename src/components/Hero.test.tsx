import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FREE_SHIPPING_THRESHOLD_MXN } from "@/data/announcements";

import { HERO_IMAGE } from "./editorial-images";
import { Hero, HERO_HIGHLIGHTS } from "./Hero";

describe("Hero", () => {
  it("muestra la foto de ambiente con alt, medidas reales y carga prioritaria", () => {
    const html = renderToStaticMarkup(<Hero />);
    const img = html.match(/<img [^>]*>/)?.[0] ?? "";

    // En las pruebas no se carga next.config (images.unoptimized), así que la ruta puede llegar
    // envuelta por el cargador por omisión; basta con comprobar el archivo.
    expect(img).toContain(HERO_IMAGE.src.split("/").at(-1));
    expect(img).toContain(`alt="${HERO_IMAGE.alt}"`);
    expect(img).toContain(`width="${HERO_IMAGE.width}"`);
    expect(img).toContain(`height="${HERO_IMAGE.height}"`);
    expect(img).toContain('loading="eager"');
    expect(img).toContain('fetchPriority="high"');
    expect(img).toContain("object-cover object-[50%_65%]");
  });

  it("presenta el café con un único h1 y lleva a la sección Café", () => {
    const html = renderToStaticMarkup(<Hero />);

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*>De Chiapas, Veracruz y Oaxaca a tu taza<\/h1>/);
    expect(html).toMatch(/<a [^>]*href="\/#cafe"[^>]*>Conoce nuestros cafés<\/a>/);
    expect(html).not.toContain("Ladera Pro");
  });

  it("reserva el espacio de la foto con las proporciones del hero", () => {
    const html = renderToStaticMarkup(<Hero />);

    expect(html).toContain("aspect-hero-compact");
    expect(html).toContain("md:aspect-hero");
  });

  it("ofrece La diferencia como enlace secundario, sin un segundo botón", () => {
    const html = renderToStaticMarkup(<Hero />);

    const link = html.match(/<a [^>]*href="\/#diferencia"[^>]*>Descubre la diferencia<svg/)?.[0];

    expect(link).toBeDefined();
    // Es un enlace subrayado con área táctil de 44 px, no una píldora que compita con la acción.
    expect(link).toContain("min-h-11");
    expect(link).toContain("underline");
    expect(link).not.toContain("rounded-pill");
  });

  it("muestra los puntos de confianza con el umbral de envío gratis, solo desde xl", () => {
    const html = renderToStaticMarkup(<Hero />);

    expect(HERO_HIGHLIGHTS).toContain(`Envío gratis desde $${FREE_SHIPPING_THRESHOLD_MXN}`);
    for (const highlight of HERO_HIGHLIGHTS) {
      expect(html).toContain(`>${highlight}</li>`);
    }
    expect(html).toMatch(/<ul class="hidden [^"]*xl:grid"/);
  });

});

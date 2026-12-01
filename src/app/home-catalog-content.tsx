/**
 * Secciones de catálogo de la portada y su estado de carga. Viven junto a la ruta, fuera de
 * `page.tsx`, porque una página solo puede exportar los campos que define Next.js y este
 * contenido se prueba por separado.
 *
 * @packageDocumentation
 */

import { CatalogNoticePanel } from "@/components/CatalogNoticePanel";
import { CategorySection } from "@/components/CategorySection";
import { HERO_ID } from "@/components/Hero";
import { ProductGrid } from "@/components/ProductGrid";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { buildHomeCatalog, HOME_CATALOG_HEADINGS } from "@/components/home-catalog";
import { SectionNav } from "@/components/SectionNav";
import { CATALOG_SECTIONS } from "@/components/store-sections";
import { getProducts } from "@/data/products";

/**
 * Estado de carga de las secciones de catálogo.
 *
 * Pinta los mismos banners (título, texto y ancla) que tendrá la portada, porque no dependen
 * de los productos, y en el lugar de las tarjetas un esqueleto de la misma forma. Así las
 * anclas del hero y del menú ya funcionan durante la carga y la página no salta al llegar el
 * catálogo. No incluye el sub-header (ver {@link HomeCatalog}).
 *
 * @returns Las cuatro secciones con un esqueleto y un aviso para lectores de pantalla.
 */
export function HomeCatalogFallback() {
  return (
    <div aria-busy="true">
      <p className="sr-only">Cargando productos</p>
      {HOME_CATALOG_HEADINGS.map((heading) => (
        <CategorySection
          key={heading.id}
          id={heading.id}
          title={heading.title}
          description={heading.description}
        >
          <ProductGridSkeleton />
        </CategorySection>
      ))}
    </div>
  );
}

/**
 * Sub-header y secciones de catálogo de la portada (Promociones, Café, Cafeteras y
 * Accesorios). Qué muestra cada sección (tarjetas o un aviso si está vacía) lo decide
 * `buildHomeCatalog`.
 *
 * Es el único fragmento de la portada que lee el catálogo, y la página lo envuelve en
 * `<Suspense>`: así el resto (hero y secciones fijas) queda en el App Shell y se pinta al
 * instante al navegar, mientras esta parte llega por streaming.
 *
 * El sub-header va aquí y no en el App Shell porque `useActiveSection` busca las secciones en
 * el DOM una sola vez al montarse: si se montara junto al esqueleto, seguiría observando las
 * secciones de carga después de reemplazarlas. Mientras carga no hace falta, porque solo
 * aparece al pasar el hero.
 *
 * @returns El sub-header y las secciones de catálogo.
 */
export async function HomeCatalog() {
  const products = await getProducts();
  const catalog = buildHomeCatalog(products);

  return (
    <>
      <SectionNav sections={CATALOG_SECTIONS} triggerId={HERO_ID} />

      {catalog.map((section) => (
        <CategorySection
          key={section.id}
          id={section.id}
          title={section.title}
          description={section.description}
          images={section.bannerImages}
        >
          {section.content.kind === "products" ? (
            <ProductGrid products={section.content.products} />
          ) : (
            <CatalogNoticePanel notice={section.content.notice} />
          )}
        </CategorySection>
      ))}
    </>
  );
}

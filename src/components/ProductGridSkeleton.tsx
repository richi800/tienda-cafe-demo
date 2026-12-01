/**
 * Esqueleto de carga de una rejilla de productos.
 *
 * @packageDocumentation
 */

/** Tarjetas que se reservan por omisión: una fila completa en escritorio. */
const DEFAULT_CARD_COUNT = 3;

/** Propiedades de {@link ProductGridSkeleton}. */
export type ProductGridSkeletonProps = {
  /** Número de tarjetas reservadas. Por omisión, tres. */
  count?: number;
};

/**
 * Reserva el espacio de una `ProductGrid` mientras llegan los productos: la misma rejilla
 * (una columna en celular, dos desde `sm` y tres desde `lg`) con tarjetas de la misma forma
 * que `ProductCard` (foto con `--aspect-product-compact` / `--aspect-product`, nombre, notas,
 * texto, precio y botón). Así, al llegar el contenido, la página casi no se mueve.
 *
 * No simula productos: los bloques son grises, sin textos ni precios. Es decorativa
 * (`aria-hidden`); quien la usa anuncia la carga con texto para lectores de pantalla. El
 * pulso solo se anima si la persona no pidió reducir el movimiento (`motion-safe`).
 *
 * @param props - Propiedades del esqueleto.
 * @returns Una lista oculta para tecnologías de asistencia.
 */
export function ProductGridSkeleton({ count = DEFAULT_CARD_COUNT }: ProductGridSkeletonProps) {
  return (
    <ul aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ul>
  );
}

/**
 * Silueta de una tarjeta de producto.
 *
 * @returns Una tarjeta blanca con bloques neutros.
 */
function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white motion-safe:animate-pulse">
      <div className="aspect-product-compact w-full bg-neutral-100 md:aspect-product" />
      <div className="flex flex-1 flex-col items-center gap-3 p-6">
        <div className="h-7 w-2/3 rounded-sm bg-neutral-100" />
        <div className="h-8 w-1/2 rounded-pill bg-neutral-100" />
        <div className="h-5 w-full rounded-sm bg-neutral-100" />
        <div className="h-5 w-4/5 rounded-sm bg-neutral-100" />
        <div className="mt-auto flex w-full flex-col items-center gap-4 pt-2">
          <div className="h-7 w-24 rounded-sm bg-neutral-100" />
          <div className="h-11 w-full rounded-pill bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}

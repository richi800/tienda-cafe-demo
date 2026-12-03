/**
 * Esqueleto de carga de la página del carrito.
 *
 * @packageDocumentation
 */

/** Líneas que se reservan mientras llega el carrito. */
const SKELETON_LINES = 2;

/**
 * Reserva el espacio de `CartView` mientras se lee el carrito: la misma rejilla, líneas con la
 * forma de `CartLineItem` (cuadro de foto, textos, selector de cantidad) y el panel del resumen
 * con el lugar del botón "Pagar".
 *
 * No simula productos: bloques neutros, sin textos ni precios. Los bloques son decorativos; el
 * contenedor lleva `aria-busy` y el texto oculto "Cargando carrito". El pulso solo se anima con
 * `motion-safe`.
 *
 * @returns El esqueleto.
 */
export function CartSkeleton() {
  return (
    <div aria-busy="true">
      <p className="sr-only">Cargando carrito</p>
      <div
        aria-hidden="true"
        className="grid gap-8 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12"
      >
        <ul>
          {Array.from({ length: SKELETON_LINES }, (_, index) => (
            <li key={index} className="flex gap-4 border-b border-neutral-200 py-6 first:pt-0">
              <div className="size-20 shrink-0 rounded-md bg-neutral-100 sm:size-28" />
              <div className="flex flex-1 flex-col gap-3">
                <div className="h-6 w-2/3 rounded-sm bg-neutral-100" />
                <div className="h-5 w-1/3 rounded-sm bg-neutral-100" />
                <div className="h-11 w-32 rounded-pill bg-neutral-100" />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-4 rounded-lg bg-neutral-100 p-6">
          <div className="h-7 w-1/2 rounded-sm bg-neutral-200" />
          <div className="h-7 w-full rounded-sm bg-neutral-200" />
          <div className="h-11 w-full rounded-pill bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}

/**
 * Evento de ventana que avisa al contador del encabezado que el carrito cambió.
 *
 * El encabezado vive en el layout raíz y no puede leer el carrito en el servidor (la ficha de
 * producto exige salida estática), así que los formularios del carrito publican el total de
 * piezas que devuelve la acción y el contador lo escucha, sin pedirlo otra vez a la API.
 *
 * @packageDocumentation
 */

/** Nombre del evento de ventana con el nuevo total de piezas del carrito. */
export const CART_QUANTITY_EVENT = "cafe-ladera:cart-quantity";

/** Datos que lleva el evento {@link CART_QUANTITY_EVENT}. */
export type CartQuantityDetail = {
  /** Total de piezas en el carrito después del cambio. */
  totalQuantity: number;
};

/**
 * Publica el nuevo total de piezas del carrito. No hace nada fuera del navegador.
 *
 * @param totalQuantity - Total de piezas que devolvió la acción del carrito.
 */
export function dispatchCartQuantity(totalQuantity: number): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<CartQuantityDetail>(CART_QUANTITY_EVENT, { detail: { totalQuantity } }),
  );
}

/**
 * Escucha los cambios del total de piezas del carrito.
 *
 * @param listener - Función que recibe el nuevo total.
 * @returns Una función que deja de escuchar; pensada para la limpieza de `useEffect`.
 */
export function subscribeToCartQuantity(listener: (totalQuantity: number) => void): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<CartQuantityDetail>).detail;

    // Se descartan eventos mal formados para no mostrar un contador inválido.
    if (Number.isInteger(detail?.totalQuantity) && detail.totalQuantity >= 0) {
      listener(detail.totalQuantity);
    }
  };

  window.addEventListener(CART_QUANTITY_EVENT, handler);
  return () => window.removeEventListener(CART_QUANTITY_EVENT, handler);
}

/**
 * Contenido de la página del carrito. Vive junto a la ruta, fuera de `page.tsx`, porque una
 * página solo puede exportar los campos que define Next.js y este contenido se prueba por
 * separado.
 *
 * @packageDocumentation
 */

import { removeCartLineAction, updateCartLineAction } from "@/app/cart-actions";
import { CartNotice } from "@/components/CartNotice";
import { CartView } from "@/components/CartView";
import { getCart, isCartEnabled } from "@/data/cart";

/**
 * Lee el carrito del visitante y elige el estado de la página: tienda sin Shopify, carrito
 * vacío (también si no hay carrito o caducó) o la lista con el resumen.
 *
 * Lee la cookie del carrito, así que la página la renderiza dentro de `<Suspense>`. Sin
 * variables de Shopify no llega a leerla y el aviso queda prerenderizado.
 *
 * @returns El contenido del carrito.
 */
export async function CartContent() {
  if (!isCartEnabled()) {
    return <CartNotice kind="disabled" />;
  }

  const cart = await getCart();

  if (cart === null || cart.lines.length === 0) {
    return <CartNotice kind="empty" />;
  }

  return (
    <CartView cart={cart} updateAction={updateCartLineAction} removeAction={removeCartLineAction} />
  );
}

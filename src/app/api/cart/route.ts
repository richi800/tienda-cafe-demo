/**
 * Resumen del carrito del visitante para el contador del encabezado.
 *
 * Existe porque el encabezado vive en el layout raíz y la ficha de producto exige salida
 * estática (`ensureStatic = "navigation"`): el layout no puede leer la cookie del carrito en el
 * servidor, así que el contador la pide desde el navegador.
 *
 * @packageDocumentation
 */

import { getCart } from "@/data/cart";

/** Respuesta de `GET /api/cart`. */
export type CartSummary = {
  /** Total de piezas en el carrito; 0 si no hay carrito. */
  totalQuantity: number;
};

/**
 * Devuelve el total de piezas del carrito del visitante. No se guarda en caché porque depende
 * de la cookie de cada visitante.
 *
 * @returns Un JSON con la forma {@link CartSummary}.
 */
export async function GET(): Promise<Response> {
  const cart = await getCart();
  const summary: CartSummary = { totalQuantity: cart?.totalQuantity ?? 0 };

  return Response.json(summary, { headers: { "Cache-Control": "private, no-store" } });
}

/**
 * Modelo del carrito de compra, independiente de la fuente de datos, y reglas puras para
 * validar lo que llega de un formulario.
 *
 * @packageDocumentation
 */

import type { Money } from "./money";
import type { ProductImage } from "./product";

/** Cantidad máxima de una misma variante en el carrito; suficiente para una demostración. */
export const MAX_LINE_QUANTITY = 10;

/** Línea del carrito: una variante de producto y su cantidad. */
export type CartLine = {
  /** Identificador de la línea en el carrito; se usa para cambiarla o quitarla. */
  id: string;
  /** Cantidad de piezas. */
  quantity: number;
  /** Identificador de la variante comprada. */
  variantId: string;
  /** `handle` del producto, para enlazar a su ficha. */
  productHandle: string;
  /** Nombre del producto. */
  productTitle: string;
  /** Nombre de la variante; vacío si el producto solo tiene una. */
  variantTitle: string;
  /** Foto del producto o de la variante, si tiene. */
  image?: ProductImage;
  /** Precio de una pieza. */
  unitPrice: Money;
  /** Importe de la línea (precio por cantidad, con descuentos aplicados). */
  totalPrice: Money;
};

/** Carrito de compra. */
export type Cart = {
  /** Identificador del carrito en la fuente de datos. */
  id: string;
  /** Líneas en el orden en que se agregaron. */
  lines: readonly CartLine[];
  /** Suma de las cantidades de todas las líneas. */
  totalQuantity: number;
  /** Subtotal antes de envío e impuestos. */
  subtotal: Money;
  /** Dirección de la página de pago alojada por la plataforma de comercio. */
  checkoutUrl: string;
};

/**
 * Lee y valida la cantidad que llega de un formulario.
 *
 * @param value - Valor crudo del campo; `null` si el campo no se envió.
 * @returns Un entero entre 1 y {@link MAX_LINE_QUANTITY}.
 * @throws {RangeError} Si el valor no es un entero dentro de ese rango.
 */
export function parseQuantity(value: unknown): number {
  const quantity = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value) : NaN;

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
    throw new RangeError(`Cantidad inválida: debe ser un entero entre 1 y ${MAX_LINE_QUANTITY}.`);
  }

  return quantity;
}

/**
 * Cantidad de una variante en el carrito.
 *
 * @param cart - Carrito, o `null` si aún no existe.
 * @param variantId - Variante que se busca.
 * @returns Las piezas de esa variante; 0 si no está.
 */
export function quantityInCart(cart: Cart | null, variantId: string): number {
  return cart?.lines.find((line) => line.variantId === variantId)?.quantity ?? 0;
}

/**
 * Calcula cuántas piezas de una variante se pueden agregar sin pasar del máximo por línea.
 *
 * @param cart - Carrito actual, o `null` si aún no existe.
 * @param variantId - Variante que se quiere agregar.
 * @param requested - Cantidad pedida.
 * @returns La cantidad que cabe; 0 si la línea ya está en el máximo.
 */
export function quantityThatFits(cart: Cart | null, variantId: string, requested: number): number {
  return Math.max(0, Math.min(requested, MAX_LINE_QUANTITY - quantityInCart(cart, variantId)));
}

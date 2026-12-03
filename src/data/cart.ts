/**
 * Repositorio del carrito: el único punto por el que las páginas y las acciones leen y
 * cambian el carrito del visitante.
 *
 * El identificador del carrito de Shopify se guarda en una cookie `httpOnly`; el carrito en sí
 * vive en Shopify. Sin las variables de entorno de Shopify (pruebas, CI, desarrollo sin
 * `.env.local`) no hay carrito y la tienda solo muestra el catálogo.
 *
 * @packageDocumentation
 */

import { cookies } from "next/headers";

import type { Cart } from "@/domain/cart";

import {
  addCartLine,
  createCart,
  fetchCart,
  removeCartLine,
  updateCartLine,
} from "@/lib/shopify/cart";
import {
  readShopifyConfig,
  SHOPIFY_ENV_VARS,
  type EnvSource,
  type ShopifyConfig,
} from "@/lib/shopify/config";

/** Nombre de la cookie con el identificador del carrito. */
export const CART_COOKIE = "cart_id";

/** Duración de la cookie: dos semanas, como un carrito que se retoma días después. */
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

/**
 * Indica si la tienda puede vender, es decir, si están las variables de Shopify.
 *
 * @param env - Origen de las variables de entorno; por omisión `process.env`.
 * @returns `true` si el carrito está disponible.
 */
export function isCartEnabled(env: EnvSource = process.env): boolean {
  return SHOPIFY_ENV_VARS.every((name) => env[name]?.trim());
}

/**
 * Obtiene la configuración de Shopify para el carrito.
 *
 * @returns La configuración.
 * @throws {Error} Si faltan variables de entorno.
 */
function cartConfig(): ShopifyConfig {
  return readShopifyConfig();
}

/**
 * Lee el carrito del visitante. Usa la cookie de la petición, así que solo puede llamarse
 * dentro de `<Suspense>` o en una acción del servidor.
 *
 * @returns El carrito, o `null` si no hay carrito, si caducó o si Shopify no responde.
 */
export async function getCart(): Promise<Cart | null> {
  if (!isCartEnabled()) {
    return null;
  }

  const cartId = (await cookies()).get(CART_COOKIE)?.value;

  if (!cartId) {
    return null;
  }

  try {
    return await fetchCart(cartConfig(), cartId);
  } catch (error) {
    // Sin carrito la tienda sigue funcionando; solo se registra el mensaje, nunca el token.
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`No se pudo leer el carrito de Shopify. ${message}`);
    return null;
  }
}

/**
 * Guarda el identificador del carrito en la cookie. Solo funciona en acciones del servidor.
 *
 * @param cartId - Identificador del carrito.
 */
async function saveCartId(cartId: string): Promise<void> {
  (await cookies()).set(CART_COOKIE, cartId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  });
}

/**
 * Agrega una variante al carrito del visitante; si aún no tiene carrito, o el suyo ya no
 * existe, crea uno nuevo y guarda su identificador.
 *
 * @param current - Carrito actual del visitante, o `null`.
 * @param variantId - Variante que se agrega.
 * @param quantity - Cantidad de piezas.
 * @returns El carrito actualizado.
 * @throws {Error} Si Shopify rechaza la operación o no responde.
 */
export async function addToCart(
  current: Cart | null,
  variantId: string,
  quantity: number,
): Promise<Cart> {
  if (current !== null) {
    return addCartLine(cartConfig(), current.id, variantId, quantity);
  }

  const cart = await createCart(cartConfig(), variantId, quantity);
  await saveCartId(cart.id);
  return cart;
}

/**
 * Cambia la cantidad de una línea del carrito del visitante.
 *
 * @param cart - Carrito del visitante.
 * @param lineId - Línea que se cambia; debe pertenecer al carrito.
 * @param quantity - Nueva cantidad.
 * @returns El carrito actualizado.
 * @throws {Error} Si Shopify rechaza la operación o no responde.
 */
export async function changeCartLine(cart: Cart, lineId: string, quantity: number): Promise<Cart> {
  return updateCartLine(cartConfig(), cart.id, lineId, quantity);
}

/**
 * Quita una línea del carrito del visitante.
 *
 * @param cart - Carrito del visitante.
 * @param lineId - Línea que se quita; debe pertenecer al carrito.
 * @returns El carrito actualizado.
 * @throws {Error} Si Shopify rechaza la operación o no responde.
 */
export async function deleteCartLine(cart: Cart, lineId: string): Promise<Cart> {
  return removeCartLine(cartConfig(), cart.id, lineId);
}

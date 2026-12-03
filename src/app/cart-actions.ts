"use server";

/**
 * Acciones del servidor del carrito: agregar un producto, cambiar la cantidad de una línea y
 * quitarla. Se pueden invocar con un POST directo, no solo desde la interfaz, así que validan
 * todo lo que reciben: la variante debe existir en el catálogo y la línea, en el carrito del
 * visitante.
 *
 * Todas devuelven un {@link CartActionState} para usarlas con `useActionState`.
 *
 * @packageDocumentation
 */

import { refresh } from "next/cache";

import {
  MAX_LINE_QUANTITY,
  parseQuantity,
  quantityInCart,
  quantityThatFits,
} from "@/domain/cart";

import { addToCart, changeCartLine, deleteCartLine, getCart, isCartEnabled } from "@/data/cart";
import { getProducts } from "@/data/products";

/**
 * Resultado de una acción del carrito, con un mensaje para anunciarlo en la interfaz. Si el
 * carrito cambió, `totalQuantity` trae el total de piezas para actualizar el contador del
 * encabezado sin otra petición.
 */
export type CartActionState =
  | { status: "idle" }
  | { status: "success"; message: string; totalQuantity: number }
  | { status: "error"; message: string; totalQuantity?: number };

/** Mensaje genérico cuando Shopify falla; el detalle técnico solo va al registro del servidor. */
const SERVICE_ERROR = "No pudimos actualizar tu carrito. Intenta de nuevo en un momento.";

/**
 * Agrega un producto al carrito. Espera los campos `variantId` y `quantity`.
 *
 * @param _previous - Estado anterior; no se usa.
 * @param formData - Datos del formulario.
 * @returns El resultado con el mensaje para el visitante.
 */
export async function addToCartAction(
  _previous: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  if (!isCartEnabled()) {
    return { status: "error", message: "La compra no está disponible en esta demostración." };
  }

  const variantId = formData.get("variantId");
  const product =
    typeof variantId === "string"
      ? (await getProducts()).find((item) => item.variantId === variantId)
      : undefined;

  if (typeof variantId !== "string" || product === undefined) {
    return { status: "error", message: "Ese producto no existe en el catálogo." };
  }

  if (!product.availableForSale) {
    return { status: "error", message: `${product.title} está agotado.` };
  }

  let requested: number;
  try {
    requested = parseQuantity(formData.get("quantity") ?? "1");
  } catch (error) {
    return { status: "error", message: (error as Error).message };
  }

  return runCartChange(async () => {
    const cart = await getCart();
    const quantity = quantityThatFits(cart, variantId, requested);

    if (quantity === 0) {
      return {
        status: "error",
        message: `Ya tienes el máximo de ${MAX_LINE_QUANTITY} piezas de ${product.title}.`,
      };
    }

    const updated = await addToCart(cart, variantId, quantity);
    const total = quantityInCart(updated, variantId);

    // Shopify ajusta la cantidad a las existencias sin marcarlo como error.
    if (total < quantityInCart(cart, variantId) + quantity) {
      return {
        status: "error",
        message: `Solo hay ${total} piezas disponibles de ${product.title}; ya están en tu carrito.`,
        totalQuantity: updated.totalQuantity,
      };
    }

    return {
      status: "success",
      message: `${product.title} se agregó al carrito.`,
      totalQuantity: updated.totalQuantity,
    };
  });
}

/**
 * Cambia la cantidad de una línea del carrito. Espera los campos `lineId` y `quantity`.
 *
 * @param _previous - Estado anterior; no se usa.
 * @param formData - Datos del formulario.
 * @returns El resultado con el mensaje para el visitante.
 */
export async function updateCartLineAction(
  _previous: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  let quantity: number;
  try {
    quantity = parseQuantity(formData.get("quantity"));
  } catch (error) {
    return { status: "error", message: (error as Error).message };
  }

  return runCartChange(async () => {
    const found = await findOwnLine(formData.get("lineId"));

    if (found === null) {
      return { status: "error", message: "Ese producto ya no está en tu carrito." };
    }

    const updated = await changeCartLine(found.cart, found.line.id, quantity);
    const available = updated.lines.find((line) => line.id === found.line.id)?.quantity ?? 0;

    if (available < quantity) {
      return {
        status: "error",
        message: `Solo hay ${available} piezas disponibles de ${found.line.productTitle}.`,
        totalQuantity: updated.totalQuantity,
      };
    }

    return {
      status: "success",
      message: `Cantidad de ${found.line.productTitle} actualizada a ${quantity}.`,
      totalQuantity: updated.totalQuantity,
    };
  });
}

/**
 * Quita una línea del carrito. Espera el campo `lineId`.
 *
 * @param _previous - Estado anterior; no se usa.
 * @param formData - Datos del formulario.
 * @returns El resultado con el mensaje para el visitante.
 */
export async function removeCartLineAction(
  _previous: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  return runCartChange(async () => {
    const found = await findOwnLine(formData.get("lineId"));

    if (found === null) {
      return { status: "error", message: "Ese producto ya no está en tu carrito." };
    }

    const updated = await deleteCartLine(found.cart, found.line.id);
    return {
      status: "success",
      message: `${found.line.productTitle} se quitó del carrito.`,
      totalQuantity: updated.totalQuantity,
    };
  });
}

/**
 * Busca una línea en el carrito del visitante, para no tocar líneas ajenas.
 *
 * @param lineId - Identificador recibido del formulario.
 * @returns El carrito y la línea, o `null` si la línea no es del visitante.
 */
async function findOwnLine(lineId: FormDataEntryValue | null) {
  const cart = await getCart();
  const line = cart?.lines.find((item) => item.id === lineId);

  return cart && line ? { cart, line } : null;
}

/**
 * Ejecuta un cambio del carrito, refresca la interfaz y convierte los fallos de Shopify en un
 * mensaje para el visitante.
 *
 * @param change - Cambio que se aplica.
 * @returns El resultado del cambio, o un error genérico si Shopify falla.
 */
async function runCartChange(change: () => Promise<CartActionState>): Promise<CartActionState> {
  try {
    const result = await change();
    refresh();
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Falló un cambio del carrito. ${message}`);
    return { status: "error", message: SERVICE_ERROR };
  }
}

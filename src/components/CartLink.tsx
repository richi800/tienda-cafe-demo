"use client";

/**
 * Enlace al carrito del encabezado, con el número de piezas.
 *
 * @packageDocumentation
 */

import { useEffect, useState } from "react";

import { subscribeToCartQuantity } from "./cart-events";
import { CART_PATH } from "./cart-links";
import { IconButton } from "./IconButton";
import { BagIcon } from "./icons";

/** Ruta del resumen del carrito (`src/app/api/cart/route.ts`). */
export const CART_SUMMARY_ENDPOINT = "/api/cart";

/**
 * Describe una cantidad de productos con el singular o plural correcto.
 *
 * @param count - Cantidad de productos.
 * @returns Por ejemplo `"1 producto"` o `"3 productos"`.
 */
export function formatItemCount(count: number): string {
  return count === 1 ? "1 producto" : `${count} productos`;
}

/**
 * Pide al servidor el total de piezas del carrito del visitante.
 *
 * @param signal - Señal para cancelar la petición al desmontar.
 * @returns El total, o `null` si la respuesta no es válida.
 * @throws El error de `fetch` si la red falla o la petición se cancela.
 */
async function fetchCartQuantity(signal: AbortSignal): Promise<number | null> {
  const response = await fetch(CART_SUMMARY_ENDPOINT, { cache: "no-store", signal });

  if (!response.ok) {
    return null;
  }

  const body: unknown = await response.json();
  const total = (body as { totalQuantity?: unknown } | null)?.totalQuantity;

  return typeof total === "number" && Number.isInteger(total) && total >= 0 ? total : null;
}

/**
 * Icono de la bolsa enlazado a `/carrito`, con el número de piezas encima.
 *
 * Decisión: es un componente de cliente porque el layout no puede leer la cookie del carrito
 * (la ficha de producto exige salida estática). Al montarse pide `GET /api/cart` y después
 * escucha el evento que publican los formularios del carrito con el total que devolvió cada
 * acción, así que no vuelve a consultar al servidor.
 *
 * Mientras no llega el total no se muestra número y el enlace se llama solo "Carrito", para no
 * anunciar un 0 que quizá no es cierto. El contador está posicionado de forma absoluta, así que
 * aparecer no mueve nada. Si la petición falla, el enlace sigue funcionando sin número.
 *
 * @returns El enlace al carrito.
 */
export function CartLink() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Si una acción publica el total antes de que responda la API, gana la acción: es más
    // reciente que la lectura que se pidió al montar.
    let updatedByAction = false;

    const unsubscribe = subscribeToCartQuantity((total) => {
      updatedByAction = true;
      setCount(total);
    });

    fetchCartQuantity(controller.signal)
      .then((total) => {
        if (total !== null && !updatedByAction) {
          setCount(total);
        }
      })
      .catch(() => {
        // Sin total el enlace sigue llevando al carrito; no hace falta avisar.
      });

    return () => {
      unsubscribe();
      controller.abort();
    };
  }, []);

  const label = count === null ? "Carrito" : `Carrito, ${formatItemCount(count)}`;

  return (
    <IconButton label={label} href={CART_PATH} badge={count ?? undefined}>
      <BagIcon />
    </IconButton>
  );
}

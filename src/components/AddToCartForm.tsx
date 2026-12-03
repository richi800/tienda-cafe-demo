"use client";

/**
 * Formulario "Agregar al carrito" de la ficha de producto.
 *
 * @packageDocumentation
 */

import Link from "next/link";
import { useId } from "react";

import { MAX_LINE_QUANTITY } from "@/domain/cart";

import { Button } from "./Button";
import { CART_PATH } from "./cart-links";
import { preventBlockedSubmit, useCartAction, type CartAction } from "./use-cart-action";

/** Cantidades que ofrece el selector: de 1 al máximo por línea. */
const QUANTITY_OPTIONS = Array.from({ length: MAX_LINE_QUANTITY }, (_, index) => index + 1);

/** Propiedades de {@link AddToCartForm}. */
export type AddToCartFormProps = {
  /** Variante que se agrega; viene de `Product.variantId`. */
  variantId: string;
  /** Acción del servidor que agrega la variante (`addToCartAction`). */
  action: CartAction;
};

/**
 * Selector de cantidad y botón principal "Agregar al carrito", con el resultado anunciado en
 * una región `role="status"`.
 *
 * Decisión: la cantidad se elige con un `<select>` nativo y no con botones de más y menos,
 * porque en celular abre el selector del sistema, no envía nada al cambiar y cabe en la misma
 * fila que el botón (96 px), que así sigue siendo el elemento dominante.
 *
 * Estados: listo, enviando ("Agregando...", sin permitir un segundo envío), agregado (mensaje
 * y enlace "Ver carrito") y error (mensaje de la acción, por ejemplo existencias o máximo por
 * línea). Cada resultado se vuelve a anunciar aunque el texto se repita.
 *
 * @param props - Propiedades del formulario.
 * @returns El formulario de compra.
 */
export function AddToCartForm({ variantId, action }: AddToCartFormProps) {
  const [{ result, submission }, formAction, pending] = useCartAction(action);
  const quantityId = useId();

  return (
    <form
      action={formAction}
      onSubmit={(event) => preventBlockedSubmit(event, pending)}
      className="flex flex-col"
    >
      <input type="hidden" name="variantId" value={variantId} />

      <div className="flex items-end gap-3">
        <div className="flex w-24 shrink-0 flex-col gap-1">
          <label htmlFor={quantityId} className="text-sm font-semibold text-ink-900">
            Cantidad
          </label>
          <select
            id={quantityId}
            name="quantity"
            defaultValue="1"
            className="min-h-11 w-full rounded-md border border-neutral-500 bg-white px-3 text-base text-ink-900"
          >
            {QUANTITY_OPTIONS.map((quantity) => (
              <option key={quantity} value={quantity}>
                {quantity}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" busy={pending} className="flex-1">
          {pending ? "Agregando..." : "Agregar al carrito"}
        </Button>
      </div>

      {/* La región existe desde el inicio para que los lectores de pantalla anuncien cambios. */}
      <div role="status">
        {result.status !== "idle" && (
          <p
            key={submission}
            className={`mt-3 flex flex-wrap items-center gap-x-3 rounded-md px-4 py-2 text-ink-900 ${
              result.status === "success" ? "bg-neutral-100" : "border border-ink-900 font-semibold"
            }`}
          >
            <span className="py-2">{result.message}</span>
            {result.status === "success" && (
              <Link
                href={CART_PATH}
                className="inline-flex min-h-11 items-center rounded-sm font-semibold underline underline-offset-4 hover:decoration-2"
              >
                Ver carrito
              </Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}

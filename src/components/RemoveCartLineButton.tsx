"use client";

/**
 * Botón "Quitar" de una línea del carrito.
 *
 * @packageDocumentation
 */

import { useCartFeedback } from "./CartFeedback";
import { CART_HEADING_ID } from "./cart-links";
import {
  preventBlockedSubmit,
  useCartAction,
  type CartAction,
  type CartActionResult,
} from "./use-cart-action";

/** Propiedades de {@link RemoveCartLineButton}. */
export type RemoveCartLineButtonProps = {
  /** Línea del carrito que se quita. */
  lineId: string;
  /** Nombre del producto, para nombrar el botón. */
  productTitle: string;
  /** Acción del servidor que quita la línea (`removeCartLineAction`). */
  action: CartAction;
};

/**
 * Botón de texto subrayado que quita la línea del carrito. Es una acción secundaria: no
 * compite con "Pagar".
 *
 * Al quitarse la línea, el botón desaparece; por eso el foco pasa al título de la página
 * ({@link CART_HEADING_ID}) y el resultado se anuncia en la región de `CartFeedback`.
 *
 * @param props - Propiedades del botón.
 * @returns Un formulario con el botón.
 */
export function RemoveCartLineButton({ lineId, productTitle, action }: RemoveCartLineButtonProps) {
  const announce = useCartFeedback();
  const [, formAction, pending] = useCartAction(action, {
    onResult: (result: CartActionResult) => {
      announce(result);
      if (result.status === "success") {
        document.getElementById(CART_HEADING_ID)?.focus();
      }
    },
  });

  return (
    <form action={formAction} onSubmit={(event) => preventBlockedSubmit(event, pending)}>
      <input type="hidden" name="lineId" value={lineId} />
      <button
        type="submit"
        aria-disabled={pending ? "true" : undefined}
        className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-semibold text-ink-900 underline underline-offset-4 hover:decoration-2 aria-disabled:cursor-progress"
      >
        {pending ? (
          "Quitando..."
        ) : (
          <>
            Quitar <span className="sr-only">{productTitle} del carrito</span>
          </>
        )}
      </button>
    </form>
  );
}

"use client";

/**
 * Selector de cantidad de una línea del carrito.
 *
 * @packageDocumentation
 */

import { useOptimistic } from "react";

import { MAX_LINE_QUANTITY } from "@/domain/cart";

import { useCartFeedback } from "./CartFeedback";
import { MinusIcon, PlusIcon } from "./icons";
import { preventBlockedSubmit, useCartAction, type CartAction } from "./use-cart-action";

/** Propiedades de {@link CartQuantityStepper}. */
export type CartQuantityStepperProps = {
  /** Línea del carrito que se cambia. */
  lineId: string;
  /** Nombre del producto, para nombrar los botones. */
  productTitle: string;
  /** Cantidad actual de la línea. */
  quantity: number;
  /** Acción del servidor que cambia la cantidad (`updateCartLineAction`). */
  action: CartAction;
};

const STEP_BUTTON_CLASSES =
  "inline-flex size-11 items-center justify-center rounded-pill text-ink-900 transition-colors not-aria-disabled:hover:bg-neutral-100 not-aria-disabled:active:bg-neutral-200 aria-disabled:cursor-not-allowed aria-disabled:text-ink-500";

/**
 * Botones de restar y sumar una pieza alrededor de la cantidad. Cada botón envía la cantidad
 * nueva (campo `quantity`) junto con `lineId`.
 *
 * Decisión: se usan botones y no un `<select>` que envíe al cambiar, porque con las flechas del
 * teclado algunos navegadores disparan el cambio en cada opción y se harían varios envíos. La
 * cantidad cambia en pantalla de inmediato (`useOptimistic`) y vuelve a la real si la acción
 * falla. En 1 el botón de restar queda no disponible (para eso está "Quitar") y en el máximo
 * por línea, el de sumar. El resultado se anuncia en la región de `CartFeedback`.
 *
 * @param props - Propiedades del selector.
 * @returns Un formulario con los dos botones y la cantidad.
 */
export function CartQuantityStepper({
  lineId,
  productTitle,
  quantity,
  action,
}: CartQuantityStepperProps) {
  const announce = useCartFeedback();
  const [shownQuantity, setShownQuantity] = useOptimistic(quantity);
  const [, formAction, pending] = useCartAction(action, {
    onSubmit: (formData) => setShownQuantity(Number(formData.get("quantity"))),
    onResult: announce,
  });

  const canDecrease = shownQuantity > 1;
  const canIncrease = shownQuantity < MAX_LINE_QUANTITY;

  return (
    <form action={formAction} onSubmit={(event) => preventBlockedSubmit(event, pending)}>
      <input type="hidden" name="lineId" value={lineId} />
      <div
        role="group"
        aria-label={`Cantidad de ${productTitle}`}
        className="inline-flex items-center rounded-pill border border-neutral-500"
      >
        <button
          type="submit"
          name="quantity"
          value={shownQuantity - 1}
          aria-disabled={!canDecrease || pending ? "true" : undefined}
          className={STEP_BUTTON_CLASSES}
        >
          <MinusIcon className="size-5" />
          <span className="sr-only">Restar una pieza de {productTitle}</span>
        </button>
        <span className="min-w-8 text-center font-semibold text-ink-900">
          <span className="sr-only">Cantidad: </span>
          {shownQuantity}
        </span>
        <button
          type="submit"
          name="quantity"
          value={shownQuantity + 1}
          aria-disabled={!canIncrease || pending ? "true" : undefined}
          className={STEP_BUTTON_CLASSES}
        >
          <PlusIcon className="size-5" />
          <span className="sr-only">Sumar una pieza de {productTitle}</span>
        </button>
      </div>
    </form>
  );
}

/**
 * Resumen del pedido con el subtotal y el paso al pago.
 *
 * @packageDocumentation
 */

import Link from "next/link";

import type { Cart } from "@/domain/cart";
import { formatPrice } from "@/domain/money";

import { Button } from "./Button";
import { CONTINUE_SHOPPING_PATH } from "./cart-links";

/** `id` de la nota que acompaña al botón "Pagar". */
export const CHECKOUT_NOTE_ID = "pago-nota";

/** Nota bajo el botón "Pagar". */
export const CHECKOUT_NOTE =
  "El envío y los impuestos se calculan en el pago. Es una tienda de prueba: no se cobra nada real.";

/** Propiedades de {@link CartSummary}. */
export type CartSummaryProps = {
  /** Carrito con al menos una línea. */
  cart: Cart;
};

/**
 * Panel `neutral-100` con el número de piezas, el subtotal, el botón principal "Pagar" y la
 * nota de envío, impuestos y tienda de prueba; debajo, "Seguir comprando" como enlace.
 *
 * Decisión: "Pagar" es un enlace normal (`<a>`) al `checkoutUrl` de Shopify y no una acción de
 * la tienda: el cobro lo hace la página de pago alojada por Shopify, fuera de esta aplicación.
 * Es la única píldora verde de la página.
 *
 * @param props - Propiedades del resumen.
 * @returns Una `<section>` nombrada por su título.
 */
export function CartSummary({ cart }: CartSummaryProps) {
  const pieces = cart.totalQuantity === 1 ? "1 pieza" : `${cart.totalQuantity} piezas`;

  return (
    <section
      aria-labelledby="resumen-titulo"
      className="flex flex-col gap-4 rounded-lg bg-neutral-100 p-6"
    >
      <h2 id="resumen-titulo" className="text-xl font-semibold tracking-tight text-ink-900">
        Resumen del pedido
      </h2>
      <dl className="flex items-baseline justify-between gap-4 border-t border-neutral-200 pt-4">
        <dt className="text-ink-700">Subtotal ({pieces})</dt>
        <dd className="text-xl font-semibold text-ink-900">{formatPrice(cart.subtotal)}</dd>
      </dl>
      <Button href={cart.checkoutUrl} external describedBy={CHECKOUT_NOTE_ID} className="w-full">
        Pagar
      </Button>
      <p id={CHECKOUT_NOTE_ID} className="text-sm text-ink-700">
        {CHECKOUT_NOTE}
      </p>
      <Link
        href={CONTINUE_SHOPPING_PATH}
        className="inline-flex min-h-11 items-center justify-center rounded-sm font-semibold text-ink-900 underline underline-offset-4 hover:decoration-2"
      >
        Seguir comprando
      </Link>
    </section>
  );
}

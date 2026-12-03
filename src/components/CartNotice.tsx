/**
 * Aviso de la página del carrito cuando no hay productos que mostrar.
 *
 * @packageDocumentation
 */

import { Button } from "./Button";
import { CONTINUE_SHOPPING_PATH } from "./cart-links";

/** Situaciones en que el carrito no tiene líneas que mostrar. */
export type CartNoticeKind = "empty" | "disabled";

/** Textos de cada aviso. */
export const CART_NOTICES: Record<CartNoticeKind, { title: string; text: string }> = {
  empty: {
    title: "Tu carrito está vacío",
    text: "Elige un café y agrégalo desde su ficha. Lo guardamos aquí hasta que pagues.",
  },
  disabled: {
    title: "La compra no está disponible en esta demostración",
    text: "Esta versión de la tienda muestra el catálogo sin conexión con la plataforma de pago, así que no se pueden agregar productos al carrito.",
  },
};

/** Propiedades de {@link CartNotice}. */
export type CartNoticeProps = {
  /** `empty` si el carrito no tiene productos; `disabled` si la tienda no puede vender. */
  kind: CartNoticeKind;
};

/**
 * Panel blanco con borde `neutral-200` con el título (`h2`), una explicación breve y el botón
 * `dark` "Seguir comprando", que lleva a la sección de café de la portada.
 *
 * Decisión: el botón es `dark` y no verde porque no compra nada; el verde queda para "Agregar
 * al carrito" y "Pagar".
 *
 * @param props - Propiedades del aviso.
 * @returns El aviso.
 */
export function CartNotice({ kind }: CartNoticeProps) {
  const { title, text } = CART_NOTICES[kind];

  return (
    <div className="flex max-w-2xl flex-col items-start gap-4 rounded-lg border border-neutral-200 bg-white p-6 md:p-10">
      <h2 className="text-xl font-semibold tracking-tight text-ink-900">{title}</h2>
      <p className="text-ink-700">{text}</p>
      <Button href={CONTINUE_SHOPPING_PATH} variant="dark" className="w-full sm:w-auto">
        Seguir comprando
      </Button>
    </div>
  );
}

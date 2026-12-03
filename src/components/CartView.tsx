/**
 * Contenido del carrito con productos: líneas y resumen.
 *
 * @packageDocumentation
 */

import type { Cart } from "@/domain/cart";

import { CartLineItem } from "./CartLineItem";
import { CartSummary } from "./CartSummary";
import type { CartAction } from "./use-cart-action";

/** Propiedades de {@link CartView}. */
export type CartViewProps = {
  /** Carrito con al menos una línea. */
  cart: Cart;
  /** Acción del servidor que cambia la cantidad de una línea (`updateCartLineAction`). */
  updateAction: CartAction;
  /** Acción del servidor que quita una línea (`removeCartLineAction`). */
  removeAction: CartAction;
};

/**
 * Lista de líneas y resumen del pedido.
 *
 * **Celular y tableta:** una columna; las líneas primero y el resumen con "Pagar" al final, que
 * es el orden de lectura natural. **Desde `lg`:** dos columnas, líneas a la izquierda y el
 * resumen a la derecha, fijo al desplazarse (`sticky`) para que "Pagar" siga a la vista con
 * carritos largos.
 *
 * @param props - Propiedades de la vista.
 * @returns Las líneas y el resumen.
 */
export function CartView({ cart, updateAction, removeAction }: CartViewProps) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
      <section aria-labelledby="carrito-productos">
        <h2 id="carrito-productos" className="sr-only">
          Productos en tu carrito
        </h2>
        <ul>
          {cart.lines.map((line) => (
            <CartLineItem
              key={line.id}
              line={line}
              updateAction={updateAction}
              removeAction={removeAction}
            />
          ))}
        </ul>
      </section>
      <div className="lg:sticky lg:top-8">
        <CartSummary cart={cart} />
      </div>
    </div>
  );
}

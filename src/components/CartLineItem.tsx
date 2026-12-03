/**
 * Línea del carrito: foto, producto, precios y controles.
 *
 * @packageDocumentation
 */

import Image from "next/image";
import Link from "next/link";

import type { CartLine } from "@/domain/cart";
import { formatPrice } from "@/domain/money";

import { CartQuantityStepper } from "./CartQuantityStepper";
import { productHref } from "./product-links";
import { RemoveCartLineButton } from "./RemoveCartLineButton";
import type { CartAction } from "./use-cart-action";

/** Propiedades de {@link CartLineItem}. */
export type CartLineItemProps = {
  /** Línea a mostrar. */
  line: CartLine;
  /** Acción del servidor que cambia la cantidad. */
  updateAction: CartAction;
  /** Acción del servidor que quita la línea. */
  removeAction: CartAction;
};

/**
 * Muestra una línea del carrito como elemento de lista.
 *
 * A la izquierda, la foto en un cuadro de 80 px (112 px desde `sm`) con `object-contain` sobre
 * `white`, o el fondo `neutral-100` si no hay foto. A la derecha, el nombre enlazado a la ficha,
 * la variante si la hay, el precio por pieza y el importe de la línea; debajo, el selector de
 * cantidad y "Quitar". La foto es decorativa porque el nombre ya está al lado.
 *
 * @param props - Propiedades de la línea.
 * @returns Un `<li>` con la línea.
 */
export function CartLineItem({ line, updateAction, removeAction }: CartLineItemProps) {
  return (
    <li className="flex gap-4 border-b border-neutral-200 py-6 first:pt-0">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-white sm:size-28">
        {line.image ? (
          <Image
            src={line.image.src}
            alt=""
            width={line.image.width}
            height={line.image.height}
            loading="lazy"
            className="absolute inset-0 size-full object-contain"
          />
        ) : (
          <div aria-hidden="true" className="size-full bg-neutral-100" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold text-ink-900">
              <Link
                href={productHref(line.productHandle)}
                className="rounded-sm underline-offset-4 hover:underline"
              >
                {line.productTitle}
              </Link>
            </h3>
            {line.variantTitle && <p className="text-sm text-ink-700">{line.variantTitle}</p>}
            <p className="text-sm text-ink-700">
              <span className="sr-only">Precio por pieza: </span>
              {formatPrice(line.unitPrice)}
              <span aria-hidden="true"> c/u</span>
            </p>
          </div>
          <p className="shrink-0 font-semibold text-ink-900">
            <span className="sr-only">Importe: </span>
            {formatPrice(line.totalPrice)}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <CartQuantityStepper
            lineId={line.id}
            productTitle={line.productTitle}
            quantity={line.quantity}
            action={updateAction}
          />
          <RemoveCartLineButton
            lineId={line.id}
            productTitle={line.productTitle}
            action={removeAction}
          />
        </div>
      </div>
    </li>
  );
}

/**
 * Botón del sistema de diseño, usable como acción o como enlace.
 *
 * @packageDocumentation
 */

import Link from "next/link";
import type { ReactNode } from "react";

/** Variantes visuales disponibles. */
export type ButtonVariant = "primary" | "secondary" | "dark";

/** Propiedades de {@link Button}. */
export type ButtonProps = {
  /** Texto o contenido del botón; debe describir la acción. */
  children: ReactNode;
  /**
   * `primary` (verde de compra) para la acción principal de la pantalla, `dark` (negro) para
   * la acción principal de un bloque editorial como el hero y `secondary` (con borde) para
   * acciones alternativas. Por defecto `primary`.
   */
  variant?: ButtonVariant;
  /** Si se indica, el botón se renderiza como enlace de navegación hacia esta ruta. */
  href?: string;
  /**
   * Marca la acción como no disponible todavía. Se renderiza un `<button>` con
   * `aria-disabled="true"` que sigue siendo enfocable, para que lectores de pantalla
   * anuncien el motivo indicado en `describedBy`. Se ignora `href` y la variante: el botón se
   * ve atenuado (`UNAVAILABLE_CLASSES`), sin hover ni estado activo.
   */
  unavailable?: boolean;
  /** `id` del texto que explica la acción o el motivo de que no esté disponible. */
  describedBy?: string;
  /** Tipo del `<button>`: `submit` dentro de un formulario. Por defecto `button`. */
  type?: "button" | "submit";
  /**
   * Marca una acción en curso (por ejemplo, el envío de un formulario). Conserva la variante y
   * agrega `aria-disabled="true"` y el cursor de espera; el texto del botón debe decir qué está
   * pasando. No usa `disabled` para no quitarle el foco; quien lo usa cancela un segundo envío.
   */
  busy?: boolean;
  /**
   * Con `href`, renderiza un `<a>` normal en lugar de `next/link`, para destinos fuera de la
   * tienda como la página de pago de Shopify.
   */
  external?: boolean;
  /** Clases adicionales de disposición, por ejemplo `w-full`. */
  className?: string;
};

const BASE_CLASSES =
  "inline-flex min-h-11 items-center justify-center rounded-pill px-6 py-2 text-base font-semibold transition-colors";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-buy-700 text-white hover:bg-buy-800 active:bg-buy-800",
  secondary:
    "border border-ink-900 text-ink-900 hover:bg-neutral-100 active:bg-neutral-200",
  dark: "bg-ink-900 text-white hover:bg-ink-700 active:bg-ink-700",
};

/**
 * Aspecto del estado no disponible, igual para todas las variantes. El texto `ink-700` sobre
 * `neutral-200` (7.06:1) se lee bien aunque el texto sea la única indicación del estado.
 */
const UNAVAILABLE_CLASSES = "cursor-not-allowed bg-neutral-200 text-ink-700";

/** Cursor de espera mientras la acción está en curso; el color de la variante no cambia. */
const BUSY_CLASSES = "cursor-progress";

/**
 * Muestra un botón con el estilo de la variante indicada.
 *
 * @param props - Propiedades del botón.
 * @returns Un enlace (de `next/link`, o `<a>` si es `external`) si recibe `href` y está
 * disponible; si no, un `<button>` del `type` indicado.
 */
export function Button({
  children,
  variant = "primary",
  href,
  unavailable = false,
  describedBy,
  type = "button",
  busy = false,
  external = false,
  className = "",
}: ButtonProps) {
  const stateClasses = unavailable
    ? UNAVAILABLE_CLASSES
    : `${VARIANT_CLASSES[variant]}${busy ? ` ${BUSY_CLASSES}` : ""}`;
  const classes = `${BASE_CLASSES} ${stateClasses} ${className}`.trim();

  if (href !== undefined && !unavailable && external) {
    return (
      <a href={href} aria-describedby={describedBy} className={classes}>
        {children}
      </a>
    );
  }

  if (href !== undefined && !unavailable) {
    return (
      <Link href={href} aria-describedby={describedBy} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      aria-disabled={unavailable || busy ? "true" : undefined}
      aria-describedby={describedBy}
      className={classes}
    >
      {children}
    </button>
  );
}

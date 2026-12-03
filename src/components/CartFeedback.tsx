"use client";

/**
 * Mensajes de resultado de la página del carrito.
 *
 * @packageDocumentation
 */

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

import type { CartActionResult } from "./use-cart-action";

/** Función que muestra y anuncia el resultado de una acción del carrito. */
type Announce = (result: CartActionResult) => void;

const CartFeedbackContext = createContext<Announce>(() => {});

/** Mensaje visible, con un número que cambia en cada anuncio. */
type Feedback = { status: "success" | "error"; message: string; sequence: number };

/** Propiedades de {@link CartFeedback}. */
export type CartFeedbackProps = {
  /** Contenido del carrito; sus formularios anuncian con {@link useCartFeedback}. */
  children: ReactNode;
};

/**
 * Región de mensajes (`role="status"`) sobre el contenido del carrito y contexto para que las
 * líneas anuncien ahí el resultado de cambiar la cantidad o quitarlas.
 *
 * Decisión: el mensaje vive fuera de cada línea porque al quitar una línea esta desaparece, y
 * con ella cualquier mensaje propio. Envuelve al límite de `<Suspense>` de la página, así que
 * sobrevive cuando el carrito pasa de tener productos a quedar vacío.
 *
 * @param props - Propiedades de la región.
 * @returns La región de mensajes seguida del contenido.
 */
export function CartFeedback({ children }: CartFeedbackProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const announce = useCallback<Announce>((result) => {
    if (result.status === "idle") {
      return;
    }
    setFeedback((current) => ({
      status: result.status,
      message: result.message,
      sequence: (current?.sequence ?? 0) + 1,
    }));
  }, []);

  return (
    <CartFeedbackContext value={announce}>
      <div role="status">
        {feedback && (
          // La key nueva hace que se anuncie otra vez un mensaje igual al anterior.
          <p
            key={feedback.sequence}
            className={`mb-6 rounded-md px-4 py-3 text-ink-900 ${
              feedback.status === "success"
                ? "bg-neutral-100"
                : "border border-ink-900 font-semibold"
            }`}
          >
            {feedback.message}
          </p>
        )}
      </div>
      {children}
    </CartFeedbackContext>
  );
}

/**
 * Devuelve la función que anuncia resultados en la región de {@link CartFeedback}. Fuera de
 * ella no hace nada.
 *
 * @returns La función para anunciar.
 */
export function useCartFeedback(): Announce {
  return useContext(CartFeedbackContext);
}

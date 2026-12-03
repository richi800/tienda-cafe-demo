"use client";

/**
 * Hook común de los formularios del carrito (agregar, cambiar cantidad y quitar).
 *
 * @packageDocumentation
 */

import { useActionState, type FormEvent } from "react";

import { dispatchCartQuantity } from "./cart-events";

/**
 * Resultado de una acción del carrito. Tiene la misma forma que `CartActionState` de
 * `src/app/cart-actions.ts`; se declara aquí porque los componentes no importan de `src/app`.
 * Si una de las dos cambia, TypeScript lo detecta donde la página pasa la acción por props.
 */
export type CartActionResult =
  | { status: "idle" }
  | { status: "success"; message: string; totalQuantity: number }
  | { status: "error"; message: string; totalQuantity?: number };

/** Acción del carrito con la firma de `useActionState`, recibida por props desde la página. */
export type CartAction = (
  previous: CartActionResult,
  formData: FormData,
) => Promise<CartActionResult>;

/**
 * Estado de un formulario del carrito: el último resultado y un número de envío que crece con
 * cada respuesta. El número sirve de `key` del mensaje para que un lector de pantalla vuelva a
 * anunciarlo aunque el texto se repita (por ejemplo, al agregar dos veces el mismo café).
 */
export type CartFormState = { result: CartActionResult; submission: number };

/** Opciones de {@link useCartAction}. */
export type UseCartActionOptions = {
  /** Se llama al enviar, antes de esperar al servidor; útil para actualizaciones optimistas. */
  onSubmit?: (formData: FormData) => void;
  /** Se llama con el resultado, aunque el formulario ya no vaya a mostrarse. */
  onResult?: (result: CartActionResult) => void;
};

const IDLE: CartActionResult = { status: "idle" };

const INITIAL_STATE: CartFormState = { result: IDLE, submission: 0 };

/**
 * Envuelve una acción del carrito con `useActionState` y, al recibir la respuesta, publica el
 * nuevo total de piezas para el contador del encabezado.
 *
 * Decisión: el aviso al contador y `onResult` se ejecutan dentro de la acción y no en un
 * efecto, porque al quitar una línea `refresh()` desmonta su formulario en el mismo render y un
 * efecto ya no llegaría a correr.
 *
 * @param action - Acción del servidor que cambia el carrito.
 * @param options - Funciones opcionales al enviar y al recibir el resultado.
 * @returns El estado, la función para el `action` del formulario y si hay un envío pendiente.
 */
export function useCartAction(action: CartAction, options: UseCartActionOptions = {}) {
  return useActionState(async (previous: CartFormState, formData: FormData) => {
    options.onSubmit?.(formData);
    const result = await action(IDLE, formData);

    if (result.status !== "idle" && result.totalQuantity !== undefined) {
      dispatchCartQuantity(result.totalQuantity);
    }
    options.onResult?.(result);

    return { result, submission: previous.submission + 1 };
  }, INITIAL_STATE);
}

/**
 * Cancela el envío de un formulario del carrito si ya hay uno en curso o si el botón que lo
 * envió está marcado con `aria-disabled`. Se usa en `onSubmit`: React no ejecuta la acción de
 * un formulario cuyo envío se canceló.
 *
 * Decisión: los botones no usan `disabled` mientras esperan porque el navegador les quitaría el
 * foco y quien navega con teclado perdería su lugar.
 *
 * @param event - Evento de envío del formulario.
 * @param pending - Si hay un envío en curso.
 */
export function preventBlockedSubmit(event: FormEvent<HTMLFormElement>, pending: boolean): void {
  const submitter = (event.nativeEvent as SubmitEvent).submitter;

  if (pending || submitter?.getAttribute("aria-disabled") === "true") {
    event.preventDefault();
  }
}

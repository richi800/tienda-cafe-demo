// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { subscribeToCartQuantity } from "./cart-events";
import { CartFeedback } from "./CartFeedback";
import { CART_HEADING_ID } from "./cart-links";
import { RemoveCartLineButton } from "./RemoveCartLineButton";
import type { CartAction, CartActionResult } from "./use-cart-action";

afterEach(cleanup);

/** Monta el botón bajo un título enfocable, como en la página del carrito. */
function setup(action: CartAction) {
  const user = userEvent.setup();
  render(
    <>
      <h1 id={CART_HEADING_ID} tabIndex={-1}>
        Tu carrito
      </h1>
      <CartFeedback>
        <RemoveCartLineButton lineId="linea-1" productTitle="Descafeinado Oaxaca" action={action} />
      </CartFeedback>
    </>,
  );
  return { user, button: screen.getByRole("button", { name: "Quitar Descafeinado Oaxaca del carrito" }) };
}

const respondWith = (result: CartActionResult) => vi.fn<CartAction>(async () => result);

describe("RemoveCartLineButton", () => {
  it("se nombra con el producto y empieza con el texto visible", () => {
    const { button } = setup(respondWith({ status: "idle" }));

    expect(button.textContent).toMatch(/^Quitar/);
  });

  it("envía la línea, anuncia el resultado, avisa al contador y lleva el foco al título", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCartQuantity(listener);
    const action = respondWith({
      status: "success",
      message: "Descafeinado Oaxaca se quitó del carrito.",
      totalQuantity: 0,
    });
    const { user, button } = setup(action);

    await user.click(button);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Descafeinado Oaxaca se quitó del carrito."),
    );
    expect(action.mock.calls[0]?.[1].get("lineId")).toBe("linea-1");
    expect(listener).toHaveBeenCalledWith(0);
    expect(document.activeElement?.id).toBe(CART_HEADING_ID);
    unsubscribe();
  });

  it("si falla anuncia el error y no mueve el foco", async () => {
    const { user, button } = setup(
      respondWith({ status: "error", message: "Ese producto ya no está en tu carrito." }),
    );

    await user.click(button);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Ese producto ya no está en tu carrito."),
    );
    expect(document.activeElement).toBe(button);
  });

  it("mientras espera dice Quitando... y no acepta un segundo envío", async () => {
    const action = vi.fn<CartAction>(() => new Promise(() => {}));
    const { user, button } = setup(action);

    await user.click(button);
    await screen.findByRole("button", { name: "Quitando..." });
    await user.click(button);

    expect(action).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });
});

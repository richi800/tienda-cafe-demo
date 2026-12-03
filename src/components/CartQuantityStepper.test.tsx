// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_LINE_QUANTITY } from "@/domain/cart";

import { subscribeToCartQuantity } from "./cart-events";
import { CartFeedback } from "./CartFeedback";
import { CartQuantityStepper } from "./CartQuantityStepper";
import type { CartAction, CartActionResult } from "./use-cart-action";

afterEach(cleanup);

/** Monta el selector dentro de la región de mensajes del carrito. */
function setup(quantity: number, action: CartAction) {
  const user = userEvent.setup();
  render(
    <CartFeedback>
      <CartQuantityStepper
        lineId="linea-1"
        productTitle="Espresso Veracruz"
        quantity={quantity}
        action={action}
      />
    </CartFeedback>,
  );
  return {
    user,
    decrease: screen.getByRole("button", { name: "Restar una pieza de Espresso Veracruz" }),
    increase: screen.getByRole("button", { name: "Sumar una pieza de Espresso Veracruz" }),
  };
}

const respondWith = (result: CartActionResult) => vi.fn<CartAction>(async () => result);

describe("CartQuantityStepper", () => {
  it("agrupa los botones con el nombre del producto y muestra la cantidad", () => {
    setup(2, respondWith({ status: "idle" }));

    const group = screen.getByRole("group", { name: "Cantidad de Espresso Veracruz" });
    expect(group.textContent).toContain("Cantidad: 2");
  });

  it("sumar envía la línea y la cantidad nueva, y anuncia el resultado", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCartQuantity(listener);
    const action = respondWith({
      status: "success",
      message: "Cantidad de Espresso Veracruz actualizada a 3.",
      totalQuantity: 5,
    });
    const { user, increase } = setup(2, action);

    await user.click(increase);

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const formData = action.mock.calls[0]?.[1];
    expect(formData?.get("lineId")).toBe("linea-1");
    expect(formData?.get("quantity")).toBe("3");
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Cantidad de Espresso Veracruz actualizada a 3.",
      ),
    );
    expect(listener).toHaveBeenCalledWith(5);
    unsubscribe();
  });

  it("restar envía la cantidad menos uno", async () => {
    const action = respondWith({ status: "success", message: "Listo.", totalQuantity: 1 });
    const { user, decrease } = setup(2, action);

    await user.click(decrease);

    await waitFor(() => expect(action.mock.calls[0]?.[1].get("quantity")).toBe("1"));
  });

  it("muestra la cantidad nueva mientras espera al servidor", async () => {
    const action = vi.fn<CartAction>(() => new Promise(() => {}));
    const { user, increase } = setup(2, action);

    await user.click(increase);

    await waitFor(() =>
      expect(screen.getByRole("group").textContent).toContain("Cantidad: 3"),
    );
  });

  it("en 1 no permite restar y en el máximo no permite sumar", async () => {
    const action = respondWith({ status: "idle" });
    const { user, decrease } = setup(1, action);

    expect(decrease.getAttribute("aria-disabled")).toBe("true");
    await user.click(decrease);
    expect(action).not.toHaveBeenCalled();

    cleanup();
    const { increase } = setup(MAX_LINE_QUANTITY, action);
    expect(increase.getAttribute("aria-disabled")).toBe("true");
  });

  it("si falla anuncia el error", async () => {
    const { user, increase } = setup(
      2,
      respondWith({ status: "error", message: "Solo hay 2 piezas disponibles de Espresso Veracruz." }),
    );

    await user.click(increase);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Solo hay 2 piezas disponibles de Espresso Veracruz.",
      ),
    );
  });
});

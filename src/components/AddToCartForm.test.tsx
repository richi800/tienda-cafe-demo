// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_LINE_QUANTITY } from "@/domain/cart";

import { AddToCartForm } from "./AddToCartForm";
import { subscribeToCartQuantity } from "./cart-events";
import type { CartAction, CartActionResult } from "./use-cart-action";

afterEach(cleanup);

/** Monta el formulario con la acción indicada. */
function setup(action: CartAction) {
  const user = userEvent.setup();
  render(<AddToCartForm variantId="gid://shopify/ProductVariant/1" action={action} />);
  return { user, button: screen.getByRole("button", { name: "Agregar al carrito" }) };
}

/** Acción simulada que responde con el resultado indicado. */
const respondWith = (result: CartActionResult) => vi.fn<CartAction>(async () => result);

describe("AddToCartForm", () => {
  it("ofrece cantidades de 1 al máximo por línea, con 1 elegido", () => {
    setup(respondWith({ status: "idle" }));
    const select = screen.getByLabelText("Cantidad") as HTMLSelectElement;

    expect(select.value).toBe("1");
    expect(Array.from(select.options, (option) => option.value)).toEqual(
      Array.from({ length: MAX_LINE_QUANTITY }, (_, index) => String(index + 1)),
    );
  });

  it("envía la variante y la cantidad elegida", async () => {
    const action = respondWith({ status: "success", message: "Listo.", totalQuantity: 2 });
    const { user, button } = setup(action);

    await user.selectOptions(screen.getByLabelText("Cantidad"), "2");
    await user.click(button);

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const formData = action.mock.calls[0]?.[1];
    expect(formData?.get("variantId")).toBe("gid://shopify/ProductVariant/1");
    expect(formData?.get("quantity")).toBe("2");
  });

  it("al agregar anuncia el resultado, enlaza al carrito y avisa al contador", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCartQuantity(listener);
    const { user, button } = setup(
      respondWith({ status: "success", message: "Café de prueba se agregó al carrito.", totalQuantity: 3 }),
    );

    await user.click(button);

    const status = await screen.findByRole("status");
    await waitFor(() => expect(status.textContent).toContain("Café de prueba se agregó al carrito."));
    expect(screen.getByRole("link", { name: "Ver carrito" }).getAttribute("href")).toBe("/carrito");
    expect(listener).toHaveBeenCalledWith(3);
    unsubscribe();
  });

  it("si falla muestra el mensaje sin el enlace al carrito", async () => {
    const { user, button } = setup(
      respondWith({ status: "error", message: "No pudimos actualizar tu carrito." }),
    );

    await user.click(button);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("No pudimos actualizar tu carrito."),
    );
    expect(screen.queryByRole("link", { name: "Ver carrito" })).toBeNull();
  });

  it("mientras espera dice Agregando... y no acepta un segundo envío", async () => {
    let finish: (result: CartActionResult) => void = () => {};
    const action = vi.fn<CartAction>(() => new Promise((resolve) => (finish = resolve)));
    const { user, button } = setup(action);

    await user.click(button);
    const pendingButton = await screen.findByRole("button", { name: "Agregando..." });
    expect(pendingButton.getAttribute("aria-disabled")).toBe("true");

    await user.click(pendingButton);
    expect(action).toHaveBeenCalledTimes(1);

    finish({ status: "success", message: "Listo.", totalQuantity: 1 });
    await screen.findByRole("button", { name: "Agregar al carrito" });
  });
});

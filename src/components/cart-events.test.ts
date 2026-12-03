// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

import { CART_QUANTITY_EVENT, dispatchCartQuantity, subscribeToCartQuantity } from "./cart-events";

describe("cart-events", () => {
  it("entrega el total publicado a quien escucha", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCartQuantity(listener);

    dispatchCartQuantity(3);
    expect(listener).toHaveBeenCalledWith(3);

    unsubscribe();
    dispatchCartQuantity(5);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("descarta eventos sin un total válido", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCartQuantity(listener);

    window.dispatchEvent(new CustomEvent(CART_QUANTITY_EVENT, { detail: { totalQuantity: -1 } }));
    window.dispatchEvent(new CustomEvent(CART_QUANTITY_EVENT, { detail: { totalQuantity: 1.5 } }));
    window.dispatchEvent(new CustomEvent(CART_QUANTITY_EVENT));

    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });
});

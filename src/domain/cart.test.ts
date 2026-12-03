import { describe, expect, it } from "vitest";

import {
  MAX_LINE_QUANTITY,
  parseQuantity,
  quantityInCart,
  quantityThatFits,
  type Cart,
} from "./cart";

/** Carrito con una línea de la variante indicada. */
function cartWith(variantId: string, quantity: number): Cart {
  const money = { amount: "220.0", currencyCode: "MXN" };
  return {
    id: "gid://shopify/Cart/1",
    totalQuantity: quantity,
    subtotal: money,
    checkoutUrl: "https://tienda.example/checkouts/1",
    lines: [
      {
        id: "gid://shopify/CartLine/1",
        quantity,
        variantId,
        productHandle: "cafe",
        productTitle: "Café",
        variantTitle: "",
        unitPrice: money,
        totalPrice: money,
      },
    ],
  };
}

describe("parseQuantity", () => {
  it("acepta enteros entre 1 y el máximo", () => {
    expect(parseQuantity("1")).toBe(1);
    expect(parseQuantity(` ${MAX_LINE_QUANTITY} `)).toBe(MAX_LINE_QUANTITY);
  });

  it("rechaza cero, negativos, decimales, texto y valores ausentes", () => {
    for (const value of ["0", "-1", "1.5", "dos", "", null, String(MAX_LINE_QUANTITY + 1)]) {
      expect(() => parseQuantity(value)).toThrow(RangeError);
    }
  });
});

describe("quantityThatFits", () => {
  it("permite la cantidad pedida si no hay carrito", () => {
    expect(quantityThatFits(null, "v1", 3)).toBe(3);
  });

  it("limita la cantidad a lo que falta para el máximo de la línea", () => {
    expect(quantityThatFits(cartWith("v1", MAX_LINE_QUANTITY - 2), "v1", 5)).toBe(2);
    expect(quantityThatFits(cartWith("v1", MAX_LINE_QUANTITY), "v1", 1)).toBe(0);
  });

  it("no cuenta las líneas de otras variantes", () => {
    expect(quantityThatFits(cartWith("v2", MAX_LINE_QUANTITY), "v1", 4)).toBe(4);
  });
});

describe("quantityInCart", () => {
  it("devuelve las piezas de la variante o 0", () => {
    expect(quantityInCart(cartWith("v1", 3), "v1")).toBe(3);
    expect(quantityInCart(cartWith("v1", 3), "v2")).toBe(0);
    expect(quantityInCart(null, "v1")).toBe(0);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Cart } from "@/domain/cart";
import type { Product } from "@/domain/product";

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  isCartEnabled: vi.fn(() => true),
  getCart: vi.fn<() => Promise<Cart | null>>(),
  addToCart: vi.fn<(cart: Cart | null, variantId: string, quantity: number) => Promise<Cart>>(),
  changeCartLine: vi.fn<(cart: Cart, lineId: string, quantity: number) => Promise<Cart>>(),
  deleteCartLine: vi.fn<(cart: Cart, lineId: string) => Promise<Cart>>(),
  getProducts: vi.fn<() => Promise<readonly Product[]>>(),
}));

vi.mock("next/cache", () => ({ refresh: mocks.refresh }));
vi.mock("@/data/cart", () => ({
  isCartEnabled: mocks.isCartEnabled,
  getCart: mocks.getCart,
  addToCart: mocks.addToCart,
  changeCartLine: mocks.changeCartLine,
  deleteCartLine: mocks.deleteCartLine,
}));
vi.mock("@/data/products", () => ({ getProducts: mocks.getProducts }));

const { addToCartAction, removeCartLineAction, updateCartLineAction } = await import(
  "./cart-actions"
);

const MONEY = { amount: "220.0", currencyCode: "MXN" };
const VARIANT = "gid://shopify/ProductVariant/10";
const IDLE = { status: "idle" } as const;

const PRODUCT: Product = {
  id: "gid://shopify/Product/1",
  handle: "cafe",
  title: "Café Chiapas",
  description: "",
  category: "coffee",
  flavorNotes: [],
  price: MONEY,
  availableForSale: true,
  variantId: VARIANT,
};

function cart(quantity: number): Cart {
  return {
    id: "gid://shopify/Cart/1",
    totalQuantity: quantity,
    subtotal: MONEY,
    checkoutUrl: "https://tienda.example/checkouts/1",
    lines:
      quantity === 0
        ? []
        : [
            {
              id: "gid://shopify/CartLine/1",
              quantity,
              variantId: VARIANT,
              productHandle: "cafe",
              productTitle: "Café Chiapas",
              variantTitle: "",
              unitPrice: MONEY,
              totalPrice: MONEY,
            },
          ],
  };
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isCartEnabled.mockReturnValue(true);
  mocks.getProducts.mockResolvedValue([PRODUCT]);
  mocks.getCart.mockResolvedValue(null);
});

describe("addToCartAction", () => {
  it("agrega la variante del catálogo y devuelve el total", async () => {
    mocks.addToCart.mockResolvedValue(cart(2));

    const result = await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "2" }));

    expect(mocks.addToCart).toHaveBeenCalledWith(null, VARIANT, 2);
    expect(result).toEqual({
      status: "success",
      message: "Café Chiapas se agregó al carrito.",
      totalQuantity: 2,
    });
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("rechaza variantes que no están en el catálogo", async () => {
    const result = await addToCartAction(
      IDLE,
      form({ variantId: "gid://shopify/ProductVariant/999", quantity: "1" }),
    );

    expect(result.status).toBe("error");
    expect(mocks.addToCart).not.toHaveBeenCalled();
  });

  it("rechaza productos agotados y cantidades inválidas", async () => {
    mocks.getProducts.mockResolvedValue([{ ...PRODUCT, availableForSale: false }]);
    expect((await addToCartAction(IDLE, form({ variantId: VARIANT }))).status).toBe("error");

    mocks.getProducts.mockResolvedValue([PRODUCT]);
    expect(
      (await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "50" }))).status,
    ).toBe("error");
    expect(mocks.addToCart).not.toHaveBeenCalled();
  });

  it("no pasa del máximo por línea", async () => {
    mocks.getCart.mockResolvedValue(cart(10));

    const result = await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "1" }));

    expect(result.status).toBe("error");
    expect(mocks.addToCart).not.toHaveBeenCalled();
  });

  it("avisa si Shopify ajustó la cantidad a las existencias", async () => {
    mocks.addToCart.mockResolvedValue(cart(4));

    const result = await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "5" }));

    expect(result).toMatchObject({ status: "error", totalQuantity: 4 });
    expect(result.status === "error" && result.message).toContain("Solo hay 4");
  });

  it("devuelve un mensaje genérico si Shopify falla, sin el detalle técnico", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.addToCart.mockRejectedValue(new Error("La Storefront API respondió con estado 500."));

    const result = await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "1" }));

    expect(result.status).toBe("error");
    expect(result.status === "error" && result.message).not.toContain("500");
  });

  it("no hace nada si la tienda no tiene Shopify", async () => {
    mocks.isCartEnabled.mockReturnValue(false);

    const result = await addToCartAction(IDLE, form({ variantId: VARIANT, quantity: "1" }));

    expect(result.status).toBe("error");
    expect(mocks.getProducts).not.toHaveBeenCalled();
  });
});

describe("updateCartLineAction y removeCartLineAction", () => {
  it("cambian y quitan solo líneas del carrito del visitante", async () => {
    mocks.getCart.mockResolvedValue(cart(1));
    mocks.changeCartLine.mockResolvedValue(cart(3));
    mocks.deleteCartLine.mockResolvedValue(cart(0));

    const updated = await updateCartLineAction(
      IDLE,
      form({ lineId: "gid://shopify/CartLine/1", quantity: "3" }),
    );
    const removed = await removeCartLineAction(IDLE, form({ lineId: "gid://shopify/CartLine/1" }));

    expect(updated).toMatchObject({ status: "success", totalQuantity: 3 });
    expect(removed).toMatchObject({ status: "success", totalQuantity: 0 });
  });

  it("rechazan líneas ajenas", async () => {
    mocks.getCart.mockResolvedValue(cart(1));

    const updated = await updateCartLineAction(
      IDLE,
      form({ lineId: "gid://shopify/CartLine/otra", quantity: "2" }),
    );
    const removed = await removeCartLineAction(
      IDLE,
      form({ lineId: "gid://shopify/CartLine/otra" }),
    );

    expect(updated.status).toBe("error");
    expect(removed.status).toBe("error");
    expect(mocks.changeCartLine).not.toHaveBeenCalled();
    expect(mocks.deleteCartLine).not.toHaveBeenCalled();
  });
});

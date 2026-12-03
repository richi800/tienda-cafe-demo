import { describe, expect, it, vi } from "vitest";

import {
  addCartLine,
  createCart,
  fetchCart,
  mapCartLine,
  removeCartLine,
  updateCartLine,
  type ShopifyCartLineNode,
  type ShopifyCartNode,
} from "./cart";
import type { ShopifyConfig } from "./config";
import type { FetchLike } from "./storefront";

const CONFIG: ShopifyConfig = {
  storeDomain: "tienda-de-prueba.myshopify.com",
  storefrontAccessToken: "token-de-prueba",
  apiVersion: "2026-10",
};

const MONEY = { amount: "220.0", currencyCode: "MXN" };

function lineNode(overrides: Partial<ShopifyCartLineNode> = {}): ShopifyCartLineNode {
  return {
    id: "gid://shopify/CartLine/1",
    quantity: 2,
    cost: { amountPerQuantity: MONEY, totalAmount: { amount: "440.0", currencyCode: "MXN" } },
    merchandise: {
      id: "gid://shopify/ProductVariant/10",
      title: "Default Title",
      image: null,
      product: { handle: "cafe-de-altura-chiapas", title: "Café de altura Chiapas" },
    },
    ...overrides,
  };
}

const CART_NODE: ShopifyCartNode = {
  id: "gid://shopify/Cart/1",
  checkoutUrl: "https://tienda-de-prueba.myshopify.com/cart/c/1",
  totalQuantity: 2,
  cost: { subtotalAmount: { amount: "440.0", currencyCode: "MXN" } },
  lines: { nodes: [lineNode()] },
};

/** `fetch` falso que responde siempre con `data` y guarda las peticiones. */
function respondWith(data: unknown) {
  return vi.fn<FetchLike>(async () => new Response(JSON.stringify({ data })));
}

/** Variables GraphQL de la primera petición. */
function sentVariables(fetchImpl: ReturnType<typeof respondWith>) {
  const body = fetchImpl.mock.calls[0]?.[1].body as string;
  return (JSON.parse(body) as { variables: Record<string, unknown> }).variables;
}

describe("mapCartLine", () => {
  it("omite el título de la variante única de Shopify", () => {
    expect(mapCartLine(lineNode())).toMatchObject({
      variantId: "gid://shopify/ProductVariant/10",
      productHandle: "cafe-de-altura-chiapas",
      variantTitle: "",
      unitPrice: MONEY,
      totalPrice: { amount: "440.0", currencyCode: "MXN" },
    });
  });

  it("conserva el título de una variante con opciones", () => {
    const node = lineNode();
    node.merchandise = { ...node.merchandise, title: "Grafito" };
    expect(mapCartLine(node).variantTitle).toBe("Grafito");
  });
});

describe("fetchCart", () => {
  it("adapta el carrito al dominio", async () => {
    const cart = await fetchCart(CONFIG, "gid://shopify/Cart/1", respondWith({ cart: CART_NODE }));

    expect(cart).toMatchObject({
      id: "gid://shopify/Cart/1",
      totalQuantity: 2,
      subtotal: { amount: "440.0", currencyCode: "MXN" },
      checkoutUrl: CART_NODE.checkoutUrl,
    });
    expect(cart?.lines).toHaveLength(1);
  });

  it("devuelve null si el carrito ya no existe", async () => {
    expect(await fetchCart(CONFIG, "gid://shopify/Cart/x", respondWith({ cart: null }))).toBeNull();
  });
});

describe("mutaciones del carrito", () => {
  it("crea el carrito con la variante y la cantidad", async () => {
    const fetchImpl = respondWith({ cartCreate: { cart: CART_NODE, userErrors: [] } });

    await createCart(CONFIG, "gid://shopify/ProductVariant/10", 2, fetchImpl);

    expect(sentVariables(fetchImpl).lines).toEqual([
      { merchandiseId: "gid://shopify/ProductVariant/10", quantity: 2 },
    ]);
  });

  it("agrega, cambia y quita líneas del carrito indicado", async () => {
    const add = respondWith({ cartLinesAdd: { cart: CART_NODE, userErrors: [] } });
    const update = respondWith({ cartLinesUpdate: { cart: CART_NODE, userErrors: [] } });
    const remove = respondWith({ cartLinesRemove: { cart: CART_NODE, userErrors: [] } });

    await addCartLine(CONFIG, "c1", "v1", 1, add);
    await updateCartLine(CONFIG, "c1", "l1", 3, update);
    await removeCartLine(CONFIG, "c1", "l1", remove);

    expect(sentVariables(add)).toMatchObject({ cartId: "c1", lines: [{ merchandiseId: "v1", quantity: 1 }] });
    expect(sentVariables(update)).toMatchObject({ cartId: "c1", lines: [{ id: "l1", quantity: 3 }] });
    expect(sentVariables(remove)).toMatchObject({ cartId: "c1", lineIds: ["l1"] });
  });

  it("lanza un error con los mensajes de Shopify si rechaza el cambio", async () => {
    const fetchImpl = respondWith({
      cartLinesAdd: { cart: null, userErrors: [{ message: "La variante no existe" }] },
    });

    await expect(addCartLine(CONFIG, "c1", "v1", 1, fetchImpl)).rejects.toThrow(
      "Shopify rechazó el cambio del carrito: La variante no existe",
    );
  });
});

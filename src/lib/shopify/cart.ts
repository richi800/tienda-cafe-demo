/**
 * Operaciones del carrito en la Storefront API (crear, leer, agregar, cambiar y quitar
 * líneas) y su adaptación al tipo `Cart` del dominio.
 *
 * Solo se usa en el servidor, porque recibe la configuración con el token.
 *
 * @packageDocumentation
 */

import type { Cart, CartLine } from "@/domain/cart";
import type { Money } from "@/domain/money";

import type { ShopifyConfig } from "./config";
import { mapImage, PRODUCT_IMAGE_MAX_WIDTH, type ShopifyProductNode } from "./products";
import { storefrontRequest, type FetchLike } from "./storefront";

/** Máximo de líneas que se piden; la tienda limita la cantidad por línea y el catálogo es pequeño. */
export const CART_LINES_PAGE_SIZE = 50;

/** Campos del carrito que se piden en todas las operaciones. */
const CART_FIELDS = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount {
        amount
        currencyCode
      }
    }
    lines(first: $linesFirst) {
      nodes {
        id
        quantity
        cost {
          amountPerQuantity {
            amount
            currencyCode
          }
          totalAmount {
            amount
            currencyCode
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            image {
              url(transform: { maxWidth: $maxWidth, preferredContentType: WEBP })
              altText
              width
              height
            }
            product {
              handle
              title
            }
          }
        }
      }
    }
  }
`;

/** Consulta de un carrito existente. */
export const CART_QUERY = /* GraphQL */ `
  query Cart($cartId: ID!, $linesFirst: Int!, $maxWidth: Int!) {
    cart(id: $cartId) {
      ...CartFields
    }
  }
  ${CART_FIELDS}
`;

/** Crea un carrito con líneas iniciales. */
export const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!]!, $linesFirst: Int!, $maxWidth: Int!) {
    cartCreate(input: { lines: $lines }) {
      cart {
        ...CartFields
      }
      userErrors {
        message
      }
    }
  }
  ${CART_FIELDS}
`;

/** Agrega líneas a un carrito; si la variante ya está, Shopify suma la cantidad. */
export const CART_LINES_ADD_MUTATION = /* GraphQL */ `
  mutation CartLinesAdd(
    $cartId: ID!
    $lines: [CartLineInput!]!
    $linesFirst: Int!
    $maxWidth: Int!
  ) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        message
      }
    }
  }
  ${CART_FIELDS}
`;

/** Cambia la cantidad de líneas existentes. */
export const CART_LINES_UPDATE_MUTATION = /* GraphQL */ `
  mutation CartLinesUpdate(
    $cartId: ID!
    $lines: [CartLineUpdateInput!]!
    $linesFirst: Int!
    $maxWidth: Int!
  ) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        message
      }
    }
  }
  ${CART_FIELDS}
`;

/** Quita líneas del carrito. */
export const CART_LINES_REMOVE_MUTATION = /* GraphQL */ `
  mutation CartLinesRemove(
    $cartId: ID!
    $lineIds: [ID!]!
    $linesFirst: Int!
    $maxWidth: Int!
  ) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ...CartFields
      }
      userErrors {
        message
      }
    }
  }
  ${CART_FIELDS}
`;

/** Línea del carrito tal como la devuelve la Storefront API. */
export type ShopifyCartLineNode = {
  id: string;
  quantity: number;
  cost: { amountPerQuantity: Money; totalAmount: Money };
  merchandise: {
    id: string;
    title: string;
    image: ShopifyProductNode["featuredImage"];
    product: { handle: string; title: string };
  };
};

/** Carrito tal como lo devuelve la Storefront API. */
export type ShopifyCartNode = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: { nodes: readonly ShopifyCartLineNode[] };
};

type CartMutationPayload = {
  cart: ShopifyCartNode | null;
  userErrors: readonly { message: string }[];
};

/** Título que Shopify da a la única variante de un producto sin opciones. */
const DEFAULT_VARIANT_TITLE = "Default Title";

/**
 * Adapta una línea de Shopify al tipo `CartLine` del dominio.
 *
 * @param node - Línea devuelta por la Storefront API.
 * @returns La línea lista para la interfaz.
 */
export function mapCartLine(node: ShopifyCartLineNode): CartLine {
  const { merchandise } = node;
  const variantTitle = merchandise.title === DEFAULT_VARIANT_TITLE ? "" : merchandise.title;

  return {
    id: node.id,
    quantity: node.quantity,
    variantId: merchandise.id,
    productHandle: merchandise.product.handle,
    productTitle: merchandise.product.title,
    variantTitle,
    image: mapImage(merchandise.image, merchandise.product.title),
    unitPrice: node.cost.amountPerQuantity,
    totalPrice: node.cost.totalAmount,
  };
}

/**
 * Adapta un carrito de Shopify al tipo `Cart` del dominio.
 *
 * @param node - Carrito devuelto por la Storefront API.
 * @returns El carrito listo para la interfaz.
 */
export function mapCart(node: ShopifyCartNode): Cart {
  return {
    id: node.id,
    lines: node.lines.nodes.map(mapCartLine),
    totalQuantity: node.totalQuantity,
    subtotal: node.cost.subtotalAmount,
    checkoutUrl: node.checkoutUrl,
  };
}

/** Variables comunes a todas las operaciones del carrito. */
const COMMON_VARIABLES = {
  linesFirst: CART_LINES_PAGE_SIZE,
  maxWidth: PRODUCT_IMAGE_MAX_WIDTH,
};

/**
 * Comprueba el resultado de una mutación y devuelve el carrito.
 *
 * @param payload - Resultado de la mutación.
 * @returns El carrito actualizado.
 * @throws {Error} Si Shopify rechazó la operación o no devolvió el carrito.
 */
function unwrapMutation(payload: CartMutationPayload): Cart {
  if (payload.userErrors.length > 0) {
    const messages = payload.userErrors.map((error) => error.message).join("; ");
    throw new Error(`Shopify rechazó el cambio del carrito: ${messages}`);
  }

  if (payload.cart === null) {
    throw new Error("Shopify no devolvió el carrito.");
  }

  return mapCart(payload.cart);
}

/**
 * Lee un carrito existente.
 *
 * @param config - Configuración de la tienda.
 * @param cartId - Identificador del carrito.
 * @param fetchImpl - Implementación de `fetch`; por omisión la global.
 * @returns El carrito, o `null` si ya no existe (por ejemplo, porque caducó o se pagó).
 * @throws {Error} Si la petición falla (ver {@link storefrontRequest}).
 */
export async function fetchCart(
  config: ShopifyConfig,
  cartId: string,
  fetchImpl?: FetchLike,
): Promise<Cart | null> {
  const data = await storefrontRequest<{ cart: ShopifyCartNode | null }>(
    config,
    CART_QUERY,
    { cartId, ...COMMON_VARIABLES },
    fetchImpl,
  );

  return data.cart === null ? null : mapCart(data.cart);
}

/**
 * Crea un carrito con una variante.
 *
 * @param config - Configuración de la tienda.
 * @param variantId - Variante que se agrega.
 * @param quantity - Cantidad de piezas.
 * @param fetchImpl - Implementación de `fetch`; por omisión la global.
 * @returns El carrito nuevo.
 * @throws {Error} Si la petición falla o Shopify rechaza la operación.
 */
export async function createCart(
  config: ShopifyConfig,
  variantId: string,
  quantity: number,
  fetchImpl?: FetchLike,
): Promise<Cart> {
  const data = await storefrontRequest<{ cartCreate: CartMutationPayload }>(
    config,
    CART_CREATE_MUTATION,
    { lines: [{ merchandiseId: variantId, quantity }], ...COMMON_VARIABLES },
    fetchImpl,
  );

  return unwrapMutation(data.cartCreate);
}

/**
 * Agrega una variante a un carrito existente.
 *
 * @param config - Configuración de la tienda.
 * @param cartId - Identificador del carrito.
 * @param variantId - Variante que se agrega.
 * @param quantity - Cantidad de piezas.
 * @param fetchImpl - Implementación de `fetch`; por omisión la global.
 * @returns El carrito actualizado.
 * @throws {Error} Si la petición falla o Shopify rechaza la operación.
 */
export async function addCartLine(
  config: ShopifyConfig,
  cartId: string,
  variantId: string,
  quantity: number,
  fetchImpl?: FetchLike,
): Promise<Cart> {
  const data = await storefrontRequest<{ cartLinesAdd: CartMutationPayload }>(
    config,
    CART_LINES_ADD_MUTATION,
    { cartId, lines: [{ merchandiseId: variantId, quantity }], ...COMMON_VARIABLES },
    fetchImpl,
  );

  return unwrapMutation(data.cartLinesAdd);
}

/**
 * Cambia la cantidad de una línea.
 *
 * @param config - Configuración de la tienda.
 * @param cartId - Identificador del carrito.
 * @param lineId - Línea que se cambia.
 * @param quantity - Nueva cantidad.
 * @param fetchImpl - Implementación de `fetch`; por omisión la global.
 * @returns El carrito actualizado.
 * @throws {Error} Si la petición falla o Shopify rechaza la operación.
 */
export async function updateCartLine(
  config: ShopifyConfig,
  cartId: string,
  lineId: string,
  quantity: number,
  fetchImpl?: FetchLike,
): Promise<Cart> {
  const data = await storefrontRequest<{ cartLinesUpdate: CartMutationPayload }>(
    config,
    CART_LINES_UPDATE_MUTATION,
    { cartId, lines: [{ id: lineId, quantity }], ...COMMON_VARIABLES },
    fetchImpl,
  );

  return unwrapMutation(data.cartLinesUpdate);
}

/**
 * Quita una línea del carrito.
 *
 * @param config - Configuración de la tienda.
 * @param cartId - Identificador del carrito.
 * @param lineId - Línea que se quita.
 * @param fetchImpl - Implementación de `fetch`; por omisión la global.
 * @returns El carrito actualizado.
 * @throws {Error} Si la petición falla o Shopify rechaza la operación.
 */
export async function removeCartLine(
  config: ShopifyConfig,
  cartId: string,
  lineId: string,
  fetchImpl?: FetchLike,
): Promise<Cart> {
  const data = await storefrontRequest<{ cartLinesRemove: CartMutationPayload }>(
    config,
    CART_LINES_REMOVE_MUTATION,
    { cartId, lineIds: [lineId], ...COMMON_VARIABLES },
    fetchImpl,
  );

  return unwrapMutation(data.cartLinesRemove);
}

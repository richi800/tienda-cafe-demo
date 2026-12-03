// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { dispatchCartQuantity } from "./cart-events";
import { CART_SUMMARY_ENDPOINT, CartLink, formatItemCount } from "./CartLink";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Simula `fetch` con la respuesta indicada. */
function stubFetch(response: Promise<Response>) {
  const fetchMock = vi.fn(() => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Devuelve el enlace al carrito, sea cual sea su nombre. */
const cartLink = () => screen.getByRole("link", { name: /^Carrito/ });

describe("CartLink", () => {
  it("enlaza a /carrito y no muestra número mientras carga", () => {
    stubFetch(new Promise(() => {}));
    render(<CartLink />);

    expect(cartLink().getAttribute("href")).toBe("/carrito");
    expect(cartLink().getAttribute("aria-label")).toBe("Carrito");
    expect(cartLink().textContent).toBe("");
  });

  it("pide el total al montarse y lo muestra en el nombre y en el contador", async () => {
    const fetchMock = stubFetch(Promise.resolve(Response.json({ totalQuantity: 3 })));
    render(<CartLink />);

    await waitFor(() => expect(cartLink().getAttribute("aria-label")).toBe("Carrito, 3 productos"));
    expect(cartLink().textContent).toBe("3");
    expect(fetchMock).toHaveBeenCalledWith(
      CART_SUMMARY_ENDPOINT,
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("se actualiza con el evento de los formularios del carrito", async () => {
    stubFetch(Promise.resolve(Response.json({ totalQuantity: 0 })));
    render(<CartLink />);
    await waitFor(() => expect(cartLink().getAttribute("aria-label")).toBe("Carrito, 0 productos"));

    act(() => dispatchCartQuantity(1));

    expect(cartLink().getAttribute("aria-label")).toBe("Carrito, 1 producto");
    expect(cartLink().textContent).toBe("1");
  });

  it("si una acción publica el total antes de que responda la API, conserva el de la acción", async () => {
    let resolve: (response: Response) => void = () => {};
    stubFetch(new Promise<Response>((done) => (resolve = done)));
    render(<CartLink />);

    act(() => dispatchCartQuantity(4));
    await act(async () => resolve(Response.json({ totalQuantity: 2 })));

    expect(cartLink().getAttribute("aria-label")).toBe("Carrito, 4 productos");
  });

  it("sin respuesta válida sigue siendo un enlace sin número", async () => {
    const fetchMock = stubFetch(Promise.resolve(new Response("error", { status: 500 })));
    render(<CartLink />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(cartLink().getAttribute("aria-label")).toBe("Carrito");
  });
});

describe("formatItemCount", () => {
  it("usa singular y plural", () => {
    expect(formatItemCount(0)).toBe("0 productos");
    expect(formatItemCount(1)).toBe("1 producto");
    expect(formatItemCount(10)).toBe("10 productos");
  });
});

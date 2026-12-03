import type { Metadata } from "next";
import { Suspense } from "react";

import { Breadcrumb } from "@/components/Breadcrumb";
import { CartFeedback } from "@/components/CartFeedback";
import { CART_HEADING_ID } from "@/components/cart-links";
import { CartSkeleton } from "@/components/CartSkeleton";
import { Container } from "@/components/Container";

import { CartContent } from "./cart-content";

/** El carrito es de cada visitante: no se indexa. */
export const metadata: Metadata = {
  title: "Carrito | Café Ladera",
  robots: { index: false, follow: true },
};

/**
 * Página del carrito: ruta de navegación, título, región de mensajes y el contenido del
 * carrito, que depende de la cookie del visitante y llega dentro de `<Suspense>` con un
 * esqueleto. El título y la ruta forman el App Shell y se pintan al instante.
 *
 * El `h1` acepta foco programático (`tabIndex={-1}`): lo recibe al quitar una línea, para que
 * el foco no se pierda con el botón que desaparece.
 *
 * @returns La página del carrito.
 */
export default function CartPage() {
  return (
    <Container className="pt-4 pb-section">
      <Breadcrumb items={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} />
      <h1
        id={CART_HEADING_ID}
        tabIndex={-1}
        className="mt-4 mb-8 font-display text-3xl font-semibold tracking-tight text-ink-900 md:text-4xl"
      >
        Tu carrito
      </h1>
      <CartFeedback>
        <Suspense fallback={<CartSkeleton />}>
          <CartContent />
        </Suspense>
      </CartFeedback>
    </Container>
  );
}

/**
 * Presentación principal de la portada.
 *
 * @packageDocumentation
 */

import Image from "next/image";
import Link from "next/link";

import { FREE_SHIPPING_THRESHOLD_MXN } from "@/data/announcements";

import { Button } from "./Button";
import { HERO_IMAGE } from "./editorial-images";
import { Container } from "./Container";
import { HeroTabs } from "./HeroTabs";
import { ChevronRightIcon } from "./icons";
import { HERO_TAB_SECTIONS } from "./store-sections";

/** `id` del hero; el sub-header lo observa para saber cuándo aparecer. */
export const HERO_ID = "inicio";

/**
 * Puntos de confianza del pie del bloque de texto. Repiten afirmaciones que la tienda ya hace
 * en La diferencia y en la franja de avisos; no añaden cifras, reseñas ni premios.
 */
export const HERO_HIGHLIGHTS: readonly string[] = [
  "Origen indicado en cada bolsa",
  "Fecha de tueste en la etiqueta",
  `Envío gratis desde $${FREE_SHIPPING_THRESHOLD_MXN}`,
];

/**
 * Muestra el hero partido: a la izquierda un bloque de color con textura de puntos, etiqueta,
 * titular sobre el origen del café, subtítulo, la acción del bloque (ir a la sección Café), un
 * enlace secundario a La diferencia y, en pantallas anchas, una fila de puntos de confianza; a
 * la derecha, la foto de ambiente (`HERO_IMAGE` de `editorial-images.ts`). Debajo, montada
 * sobre el borde inferior, la barra de pestañas por categoría.
 *
 * En celular el bloque de texto va arriba y la imagen abajo; desde `md` quedan en dos columnas
 * de igual ancho. Los puntos de confianza solo aparecen desde `xl`: en `md` y `lg` el bloque
 * mide lo mismo que la foto cuadrada y no caben sin estirarlo, y en celular alargarían la
 * primera pantalla (la franja de avisos ya anuncia el envío gratis).
 *
 * @returns La sección de bienvenida con el único `h1` de la portada.
 */
export function Hero() {
  return (
    <section id={HERO_ID} aria-labelledby="hero-titulo" className="bg-white">
      <div className="grid md:grid-cols-2">
        <div className="hero-texture flex flex-col px-gutter pt-10 pb-16 md:px-12 md:py-10 xl:px-16 xl:pt-12 xl:pb-20 2xl:px-24 2xl:pt-20 2xl:pb-24">
          <p className="flex items-center gap-3 text-sm font-semibold tracking-wide text-ink-700 uppercase">
            <span aria-hidden="true" className="h-px w-10 bg-ink-700" />
            Café de especialidad
          </p>

          <div className="flex flex-1 flex-col justify-center pt-4 md:py-4 xl:py-6">
            <h1
              id="hero-titulo"
              className="max-w-2xl font-display text-4xl font-bold tracking-tight text-balance text-ink-900 lg:text-5xl xl:text-6xl 2xl:text-7xl"
            >
              De Chiapas, Veracruz y Oaxaca a tu taza
            </h1>
            <p className="mt-4 max-w-md text-lg text-ink-700 2xl:mt-6 2xl:max-w-lg 2xl:text-xl">
              Tostamos en pequeños lotes cada semana para que cada bolsa llegue fresca y con todo
              su aroma.
            </p>
            <div className="mt-8 flex flex-col items-center gap-2 sm:flex-row sm:gap-6 md:flex-col md:items-start md:gap-2 xl:flex-row xl:items-center xl:gap-6">
              <Button href="/#cafe" variant="dark" className="w-full sm:w-auto">
                Conoce nuestros cafés
              </Button>
              <Link
                href="/#diferencia"
                className="inline-flex min-h-11 items-center gap-1 font-semibold text-ink-900 underline decoration-1 underline-offset-4 hover:decoration-2"
              >
                Descubre la diferencia
                <ChevronRightIcon className="size-4" />
              </Link>
            </div>
          </div>

          <ul className="hidden grid-cols-3 gap-6 xl:grid">
            {HERO_HIGHLIGHTS.map((highlight) => (
              <li
                key={highlight}
                className="border-t border-ink-900 pt-3 text-sm font-semibold text-ink-900"
              >
                {highlight}
              </li>
            ))}
          </ul>
        </div>

        {/*
          La proporción fija reserva el espacio (sin saltos de diseño). En 4:3 (celular) la foto
          cuadrada pierde una cuarta parte de su alto. La barra de pestañas tapa además los 32 px
          inferiores, así que el recorte se desplaza al 65 % vertical: con object-center la lata y
          el frasco quedaban bajo la barra. Así el grupo de productos queda centrado en la parte
          visible. Desde md (1:1) la foto se ve completa y la posición no tiene efecto.
        */}
        <div className="relative aspect-hero-compact w-full bg-neutral-200 md:aspect-hero">
          <Image
            src={HERO_IMAGE.src}
            alt={HERO_IMAGE.alt}
            width={HERO_IMAGE.width}
            height={HERO_IMAGE.height}
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover object-[50%_65%]"
          />
        </div>
      </div>

      <Container className="relative z-10 -mt-8">
        <HeroTabs sections={HERO_TAB_SECTIONS} />
      </Container>
    </section>
  );
}

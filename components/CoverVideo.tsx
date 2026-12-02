"use client";

import { useEffect, useRef } from "react";

/**
 * Vídeo que roda ao fundo da capa da galeria: sem som, em loop, ocupando a capa toda.
 * Enquanto carrega (ou se o celular bloquear a reprodução automática), aparece a imagem `poster`.
 * Quem ativou "reduzir movimento" no aparelho vê só a imagem parada.
 */
export function CoverVideo({ src, poster }: { src: string; poster: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
      return;
    }
    v.play().catch(() => {
      // Modo economia de bateria do iPhone, por exemplo: fica a imagem parada
    });
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster ?? undefined}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      aria-hidden
      className="absolute inset-0 size-full scale-105 object-cover blur-[2px]"
    />
  );
}

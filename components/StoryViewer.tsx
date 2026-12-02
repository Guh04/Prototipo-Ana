"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicVideo } from "@/lib/events";
import {
  ChevronLeft,
  ChevronRight,
  CloseIcon,
  DownloadIcon,
  PlayIcon,
  VolumeOff,
  VolumeOn,
} from "@/components/icons";

type Props = {
  videos: PublicVideo[];
  startIndex: number;
  eventTitle: string;
  onClose: () => void;
};

/** Quanto tempo cada foto fica na tela antes de passar para a próxima. */
const PHOTO_MS = 5000;

/**
 * Player em tela cheia, no estilo stories, para vídeos e fotos.
 * - Celular: deslize para os lados para trocar, toque nas laterais,
 *   segure para pausar e arraste para baixo para fechar.
 * - Computador: setas na tela, setas do teclado, Esc fecha e espaço pausa.
 * - Fotos passam sozinhas depois de 5 segundos; vídeos, quando terminam.
 * - O botão "voltar" do celular fecha o player em vez de sair da galeria.
 */
export function StoryViewer({ videos, startIndex, eventTitle, onClose }: Props) {
  const [index, setIndex] = useState(startIndex);
  // Guarda QUAL item está pausado: ao trocar de item, a pausa some sozinha
  const [pausedIndex, setPausedIndex] = useState<number | null>(null);
  const paused = pausedIndex === index;
  const [muted, setMuted] = useState(false);
  const [showHint, setShowHint] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const segmentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{
    x: number;
    y: number;
    axis: "x" | "y" | null;
    held: boolean;
    timer?: ReturnType<typeof setTimeout>;
  } | null>(null);

  // Relógio das fotos: tempo já exibido + momento em que voltou a contar (null = parado)
  const photoClock = useRef<{ elapsed: number; since: number | null; done: boolean }>({
    elapsed: 0,
    since: null,
    done: false,
  });
  const pausedRef = useRef(false);
  const indexRef = useRef(startIndex);

  const current = videos[index];
  const isPhoto = current.kind === "photo";
  const nextItem = videos[index + 1];
  const isFirst = index === 0;
  const isLast = index === videos.length - 1;

  const setPausedBoth = useCallback((value: boolean) => {
    pausedRef.current = value;
    setPausedIndex(value ? indexRef.current : null);
  }, []);

  // ---------- Pausar / continuar (vídeo ou relógio da foto) ----------
  const haltMedia = useCallback(() => {
    const clock = photoClock.current;
    if (clock.since !== null) {
      clock.elapsed += performance.now() - clock.since;
      clock.since = null;
    }
    videoRef.current?.pause();
  }, []);

  const resumeMedia = useCallback((photo: boolean) => {
    if (photo) {
      if (photoClock.current.since === null) photoClock.current.since = performance.now();
    } else {
      videoRef.current?.play().catch(() => {});
    }
  }, []);

  // ---------- Navegação ----------
  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, videos.length - 1));
  }, [videos.length]);

  const goPrev = useCallback(() => {
    const v = videoRef.current;
    setIndex((i) => {
      if (i === 0) {
        // no primeiro item, recomeça
        if (v) v.currentTime = 0;
        photoClock.current = { elapsed: 0, since: performance.now(), done: false };
      }
      return Math.max(i - 1, 0);
    });
  }, []);

  const requestClose = useCallback(() => {
    // Se abrimos uma "entrada" no histórico, voltar fecha o player (ver efeito abaixo)
    if (window.history.state?.vdsViewer) window.history.back();
    else onClose();
  }, [onClose]);

  const togglePause = useCallback(() => {
    if (pausedRef.current) {
      if (isPhoto && photoClock.current.done) photoClock.current = { elapsed: 0, since: null, done: false };
      resumeMedia(isPhoto);
      setPausedBoth(false);
    } else {
      haltMedia();
      setPausedBoth(true);
    }
  }, [haltMedia, isPhoto, resumeMedia, setPausedBoth]);

  // ---------- Botão "voltar" do celular fecha o player ----------
  useEffect(() => {
    if (!window.history.state?.vdsViewer) {
      window.history.pushState({ ...window.history.state, vdsViewer: true }, "");
    }
    const onPop = () => onClose();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [onClose]);

  // ---------- Trava a rolagem da página por trás ----------
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    closeBtnRef.current?.focus({ preventScroll: true });
    const t = setTimeout(() => setShowHint(false), 3200);
    return () => {
      html.style.overflow = prev;
      clearTimeout(t);
    };
  }, []);

  // ---------- Teclado ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "Escape") requestClose();
      else if (e.key === " ") {
        e.preventDefault();
        togglePause();
      } else if (e.key.toLowerCase() === "m") setMuted((m) => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, requestClose, togglePause]);

  // ---------- Começa o item atual sempre que ele muda ----------
  useEffect(() => {
    indexRef.current = index;
    pausedRef.current = false;
    photoClock.current = { elapsed: 0, since: isPhoto ? performance.now() : null, done: false };

    const v = videoRef.current;
    if (v) {
      if (isPhoto) {
        v.pause();
      } else {
        v.currentTime = 0;
        v.play().catch(() => {
          // Alguns celulares só deixam tocar automaticamente sem som
          v.muted = true;
          setMuted(true);
          v.play().catch(() => setPausedBoth(true));
        });
      }
    }

    // Barrinhas de progresso: anteriores cheias, próximas vazias
    segmentRefs.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${i < index ? 1 : 0})`;
    });
  }, [index, current.src, isPhoto, setPausedBoth]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  // ---------- Atualiza a barrinha do item atual (e passa as fotos sozinho) ----------
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const bar = segmentRefs.current[index];
      let progress = 0;
      if (isPhoto) {
        const clock = photoClock.current;
        const elapsed = clock.elapsed + (clock.since !== null ? performance.now() - clock.since : 0);
        progress = Math.min(elapsed / PHOTO_MS, 1);
        if (progress >= 1 && !clock.done) {
          clock.done = true;
          haltMedia();
          if (isLast) setPausedBoth(true);
          else goNext();
        }
      } else {
        const v = videoRef.current;
        if (v?.duration) progress = Math.min(v.currentTime / v.duration, 1);
      }
      if (bar) bar.style.transform = `scaleX(${progress})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, isPhoto, isLast, goNext, haltMedia, setPausedBoth]);

  // ---------- Gestos (toque, deslizar, segurar) ----------
  const setStage = (transform: string, opacity = 1, animate = false) => {
    const s = stageRef.current;
    if (!s) return;
    s.style.transition = animate ? "transform .25s ease, opacity .25s ease" : "none";
    s.style.transform = transform;
    s.style.opacity = String(opacity);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = { x: e.clientX, y: e.clientY, axis: null as "x" | "y" | null, held: false, timer: undefined as ReturnType<typeof setTimeout> | undefined };
    // Segurar o dedo pausa, como nos stories
    g.timer = setTimeout(() => {
      g.held = true;
      haltMedia();
    }, 260);
    gesture.current = g;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.axis && Math.hypot(dx, dy) > 10) {
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      clearTimeout(g.timer);
    }
    if (g.axis === "x") setStage(`translateX(${dx * 0.5}px)`);
    if (g.axis === "y" && dy > 0) setStage(`translateY(${dy}px) scale(${1 - dy / 1800})`, 1 - dy / 900);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    clearTimeout(g.timer);
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    setStage("none", 1, true);

    if (g.held) {
      if (!pausedRef.current) resumeMedia(isPhoto);
      return;
    }
    if (g.axis === "x" && Math.abs(dx) > 50) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }
    if (g.axis === "y" && dy > 90) {
      requestClose();
      return;
    }
    if (!g.axis) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rel = (e.clientX - rect.left) / rect.width;
      if (rel < 0.3) goPrev();
      else if (rel > 0.7) goNext();
      else togglePause();
    }
  };

  const onPointerCancel = () => {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
    setStage("none", 1, true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${eventTitle}: ${isPhoto ? "foto" : "vídeo"} ${index + 1} de ${videos.length}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
    >
      {/* Fundo desfocado (aparece no computador, ao redor do quadro) */}
      {current.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current.poster}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-3xl"
        />
      )}

      <div className="relative flex items-center gap-6">
        {/* Seta esquerda (computador) */}
        <button
          type="button"
          onClick={goPrev}
          disabled={isFirst}
          aria-label="Item anterior"
          className="hidden size-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-25 md:flex"
        >
          <ChevronLeft className="size-6" />
        </button>

        {/* Quadro 9:16 */}
        <div
          ref={stageRef}
          className="relative aspect-[9/16] h-[min(100svh,177.78vw)] overflow-hidden bg-neutral-900 md:h-[min(92svh,900px)] md:rounded-2xl md:shadow-2xl"
        >
          {/* Fundo desfocado dentro do quadro (para fotos e vídeos horizontais) */}
          {current.poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.poster}
              alt=""
              aria-hidden
              className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl"
            />
          )}

          {/* O vídeo fica sempre montado (ajuda o celular a deixar tocar com som entre um item e outro) */}
          <video
            ref={videoRef}
            src={isPhoto ? undefined : current.src}
            poster={isPhoto ? undefined : (current.poster ?? undefined)}
            playsInline
            preload="auto"
            onEnded={() => (isLast ? setPausedBoth(true) : goNext())}
            className={`absolute inset-0 size-full object-contain ${isPhoto ? "hidden" : ""}`}
          />

          {isPhoto && (
            <>
              {/* Miniatura aparece na hora; a foto original carrega por cima */}
              {current.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.poster} alt="" aria-hidden className="absolute inset-0 size-full object-contain" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.id}
                src={current.src}
                alt={current.title}
                className="absolute inset-0 size-full object-contain"
              />
            </>
          )}

          {/* Camada que recebe toques e gestos */}
          <div
            className="absolute inset-0 touch-none select-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          />

          {/* Topo: barrinhas, título e botões */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/65 via-black/25 to-transparent px-3 pb-10 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div className="flex gap-[3px]">
              {videos.map((v, i) => (
                <div key={v.id} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    ref={(el) => {
                      segmentRefs.current[i] = el;
                    }}
                    className="h-full origin-left bg-white"
                    style={{ transform: `scaleX(${i < startIndex ? 1 : 0})` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="min-w-0 text-white">
                <p className="truncate font-serif text-lg italic leading-tight">{eventTitle}</p>
                <p className="text-[11px] tracking-wider text-white/75">
                  {String(index + 1).padStart(2, "0")} / {String(videos.length).padStart(2, "0")}
                </p>
              </div>
              <div className="pointer-events-auto flex items-center gap-1">
                {!isPhoto && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Ativar som" : "Desativar som"}
                    className="flex size-10 items-center justify-center rounded-full text-white transition hover:bg-white/15"
                  >
                    {muted ? <VolumeOff className="size-5.5" /> : <VolumeOn className="size-5.5" />}
                  </button>
                )}
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={requestClose}
                  aria-label="Fechar"
                  className="flex size-10 items-center justify-center rounded-full text-white transition hover:bg-white/15"
                >
                  <CloseIcon className="size-6" />
                </button>
              </div>
            </div>
          </div>

          {/* Indicador de pausa */}
          {paused && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="flex size-16 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm">
                <PlayIcon className="ml-1 size-7" />
              </span>
            </div>
          )}

          {/* Setinhas discretas nas laterais (celular) */}
          {!isFirst && (
            <ChevronLeft className="pointer-events-none absolute left-1.5 top-1/2 size-6 -translate-y-1/2 text-white/50 md:hidden" />
          )}
          {!isLast && (
            <ChevronRight className="pointer-events-none absolute right-1.5 top-1/2 size-6 -translate-y-1/2 text-white/50 md:hidden" />
          )}

          {/* Dica inicial */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-1/2 flex justify-center transition-opacity duration-700 md:hidden ${showHint ? "opacity-100" : "opacity-0"}`}
          >
            <span className="mt-14 rounded-full bg-black/45 px-4 py-2 text-xs text-white backdrop-blur-sm">
              Deslize ou toque nas laterais para passar
            </span>
          </div>

          {/* Rodapé: título e baixar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-16">
            <p className="min-w-0 font-serif text-2xl leading-tight text-white">{current.title}</p>
            <a
              href={current.downloadUrl}
              download={current.downloadName}
              className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full bg-white/95 px-4 py-2.5 text-sm text-ink shadow-lg transition hover:bg-white"
            >
              <DownloadIcon className="size-4.5" />
              Baixar
            </a>
          </div>
        </div>

        {/* Seta direita (computador) */}
        <button
          type="button"
          onClick={goNext}
          disabled={isLast}
          aria-label="Próximo item"
          className="hidden size-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-25 md:flex"
        >
          <ChevronRight className="size-6" />
        </button>
      </div>

      {/* Pré-carrega a miniatura do próximo item para a troca ficar rápida */}
      {nextItem?.poster && <link rel="preload" as="image" href={nextItem.poster} />}
    </div>
  );
}

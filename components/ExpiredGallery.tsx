import { whatsappUrl } from "@/config/site";
import { ChatIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";

/** Tela que o cliente vê quando a validade da galeria já passou. */
export function ExpiredGallery({
  title,
  type,
  cover,
  expiredOn,
}: {
  title: string;
  type: string;
  cover: string | null;
  expiredOn: string;
}) {
  const message = `Oi! A galeria de ${title} expirou e eu gostaria de saber se ainda é possível recuperar os vídeos.`;
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-sand via-[#eadcc8] to-[#d9c2a3] px-5 py-10">
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover blur-2xl" />
      )}
      <div className="absolute inset-0 bg-ivory/60" />

      <div className="fade-up relative w-full max-w-sm rounded-[2rem] border border-white/70 bg-ivory/90 px-7 pb-8 pt-9 text-center shadow-[0_30px_80px_-30px_rgba(60,40,20,0.35)] backdrop-blur-xl">
        <Logo className="text-xl" />
        <div className="shimmer-line mx-auto mt-6 h-px w-16" />
        <p className="eyebrow mt-6 text-champagne-dark">{type}</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight">{title}</h1>
        <p className="mt-6 font-serif text-2xl italic">Esta galeria expirou</p>
        <p className="mt-2 text-sm leading-relaxed text-taupe">
          Os vídeos ficaram disponíveis até {expiredOn}. Se precisar de ajuda, fale comigo.
        </p>
        <a
          href={whatsappUrl(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink py-3.5 text-sm tracking-wide text-ivory transition hover:bg-champagne-dark"
        >
          <ChatIcon className="size-4.5" />
          Falar no WhatsApp
        </a>
      </div>
    </main>
  );
}

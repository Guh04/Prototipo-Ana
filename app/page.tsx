import Link from "next/link";
import { listShowcaseEvents, listVideos } from "@/lib/db";
import { mediaCountLabel, todayISO } from "@/lib/format";
import { coverUrl, formatEventDate } from "@/lib/events";
import { signedMediaUrl } from "@/lib/media";
import { site, whatsappUrl } from "@/config/site";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import { PlayIcon } from "@/components/icons";

const eventTypes = ["Casamentos", "Chás de bebê", "Aniversários", "15 anos", "Corporativos"];

const steps = [
  {
    title: "Eu gravo",
    text: "Durante o evento, registro os bastidores e os momentos mais bonitos no formato stories.",
  },
  {
    title: "Você recebe",
    text: "Depois da festa, chega um link com uma galeria só sua, organizada e protegida por código.",
  },
  {
    title: "Todo mundo revive",
    text: "Assista como nos stories, baixe um a um ou todos de uma vez e compartilhe com quem quiser.",
  },
];

// A página lê o banco a cada visita (os exemplos podem mudar pelo painel)
export const dynamic = "force-dynamic";

export default async function Home() {
  const showcase = await listShowcaseEvents(todayISO());

  // Miniaturas para o "leque" de stories da abertura
  const fanKeys: string[] = [];
  for (const e of showcase.slice(0, 2)) {
    const vids = await listVideos(e.id);
    for (const v of vids.slice(0, 2)) if (v.poster_key) fanKeys.push(v.poster_key);
  }
  const fan: (string | null)[] = await Promise.all(fanKeys.slice(0, 3).map((k) => signedMediaUrl(k)));
  while (fan.length < 3) fan.push(null);

  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-taupe underline-offset-4 transition hover:text-ink hover:underline"
        >
          Orçamento
        </a>
      </header>

      <main className="flex-1">
        {/* Abertura */}
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-8 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div className="fade-up text-center md:text-left">
            <p className="eyebrow text-champagne-dark">Storymaker de eventos</p>
            <h1 className="mt-5 font-serif text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
              Sua festa, contada em <em className="text-champagne">stories</em>.
            </h1>
            <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-taupe md:mx-0">
              {site.description} Do “sim” à última música da pista.
            </p>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row md:justify-start sm:justify-center">
              <a
                href="#exemplos"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm tracking-wide text-ivory transition hover:bg-champagne-dark"
              >
                <PlayIcon className="size-4" />
                Ver galerias de exemplo
              </a>
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full border border-ink/15 px-7 py-3.5 text-sm tracking-wide transition hover:border-champagne hover:text-champagne-dark"
              >
                Pedir orçamento
              </a>
            </div>
          </div>

          {/* Leque de stories */}
          <div className="relative mx-auto h-[400px] w-full max-w-[380px] sm:h-[460px]" aria-hidden>
            {fan.map((src, i) => {
              const pos = [
                "left-0 top-10 -rotate-[8deg]",
                "left-1/2 top-0 z-10 -translate-x-1/2",
                "right-0 top-10 rotate-[8deg]",
              ][i];
              return (
                <div
                  key={i}
                  className={`absolute aspect-[9/16] w-[46%] overflow-hidden rounded-[1.4rem] border-4 border-ivory bg-gradient-to-br from-sand to-champagne shadow-[0_25px_50px_-20px_rgba(60,40,20,0.45)] ${pos}`}
                >
                  {src && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt="" className="size-full object-cover" />
                  )}
                  <div className="absolute inset-x-3 top-3 flex gap-1">
                    {[0, 1, 2].map((s) => (
                      <span key={s} className={`h-[2px] flex-1 rounded-full ${s <= i ? "bg-white" : "bg-white/40"}`} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tipos de evento */}
        <section className="border-y border-line bg-sand/50">
          <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-3 px-6 py-6 font-serif text-xl italic text-ink/80 sm:text-2xl">
            {eventTypes.map((t, i) => (
              <li key={t} className="flex items-center gap-6">
                {i > 0 && <span className="text-sm not-italic text-champagne" aria-hidden>✦</span>}
                {t}
              </li>
            ))}
          </ul>
        </section>

        {/* Como funciona */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <p className="eyebrow text-center text-champagne-dark">Como funciona</p>
          <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {steps.map((s, i) => (
              <li key={s.title} className="text-center sm:text-left">
                <span className="font-serif text-5xl italic text-champagne">{i + 1}</span>
                <h3 className="mt-2 font-serif text-2xl">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-taupe">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Galerias de exemplo */}
        {showcase.length > 0 && (
        <section id="exemplos" className="mx-auto max-w-6xl scroll-mt-6 px-6 pb-24">
          <div className="text-center">
            <p className="eyebrow text-champagne-dark">Galerias de exemplo</p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl">Veja como seu cliente recebe</h2>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            {showcase.map((e) => (
              <article key={e.slug} className="group">
                <Link href={`/g/${e.slug}`} className="block">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-sand to-champagne sm:aspect-[5/6]">
                    {e.cover_key && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverUrl(e) ?? undefined}
                        alt=""
                        className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-7 text-ivory">
                      <p className="eyebrow text-ivory/80">{e.type}</p>
                      <h3 className="mt-2 font-serif text-4xl leading-none sm:text-5xl">{e.title}</h3>
                      <p className="mt-3 text-sm text-ivory/85">
                        {formatEventDate(e.date)} · {mediaCountLabel(e.video_count, e.photo_count)}
                      </p>
                    </div>
                  </div>
                </Link>
                <p className="mt-4 text-center text-sm text-taupe">
                  Código de demonstração:{" "}
                  <code className="rounded-md bg-sand px-2 py-1 font-sans tracking-widest text-ink">
                    {e.access_code}
                  </code>
                </p>
              </article>
            ))}
          </div>
        </section>
        )}
      </main>

      <SiteFooter />
    </>
  );
}

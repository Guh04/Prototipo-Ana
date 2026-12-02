import { instagramUrl, site, whatsappUrl } from "@/config/site";
import { ChatIcon, InstagramIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";

export function SiteFooter({ invite = "Vai celebrar algo especial?" }: { invite?: string }) {
  return (
    <footer className="mt-auto border-t border-line bg-sand/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-6 py-14 text-center">
        <div className="shimmer-line h-px w-24" />
        <div className="space-y-3">
          <p className="font-serif text-3xl italic leading-tight sm:text-4xl">{invite}</p>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-taupe">
            Eu registro os bastidores e os momentos mais bonitos em stories, e você recebe tudo
            numa galeria só sua.
          </p>
        </div>

        <div className="flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm tracking-wide text-ivory transition hover:bg-champagne-dark"
          >
            <ChatIcon className="size-4.5" />
            Pedir orçamento no WhatsApp
          </a>
          <a
            href={instagramUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 px-7 py-3.5 text-sm tracking-wide transition hover:border-champagne hover:text-champagne-dark"
          >
            <InstagramIcon className="size-4.5" />@{site.instagram}
          </a>
        </div>

        <div className="flex flex-col items-center gap-2 pt-4">
          <Logo className="text-xl" />
          <p className="text-xs text-taupe">
            © {new Date().getFullYear()} {site.name} · {site.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
}

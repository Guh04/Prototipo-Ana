import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="shimmer-line h-px w-16" />
      <h1 className="font-serif text-4xl">Galeria não encontrada</h1>
      <p className="max-w-sm text-sm leading-relaxed text-taupe">
        Confira se o link está completo, do jeito que você recebeu na mensagem.
      </p>
      <Link href="/" className="rounded-full border border-ink/15 px-6 py-3 text-sm transition hover:border-champagne">
        Ir para a página inicial
      </Link>
    </main>
  );
}

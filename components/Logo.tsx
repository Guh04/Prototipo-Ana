import Link from "next/link";

/** Logo em texto. Para usar um arquivo de imagem no futuro, troque o conteúdo do Link por <img>. */
export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="VemdeStories, página inicial"
      className={`font-serif text-2xl leading-none tracking-tight ${light ? "text-ivory" : "text-ink"} ${className}`}
    >
      Vemde<span className="italic text-champagne">Stories</span>
    </Link>
  );
}

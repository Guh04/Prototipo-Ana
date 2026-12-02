import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { logout } from "@/app/painel/actions";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel" },
  robots: { index: false },
};

export default async function PainelLayout({ children }: LayoutProps<"/painel">) {
  await requireAdminPage();
  return (
    <div className="flex min-h-svh flex-col bg-sand/40">
      <header className="sticky top-0 z-30 border-b border-line bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-3">
            <Logo className="text-xl" />
            <Link href="/painel" className="eyebrow text-champagne-dark hover:text-ink">
              Painel
            </Link>
          </div>
          <form action={logout}>
            <button type="submit" className="rounded-full px-3 py-2 text-sm text-taupe transition hover:bg-sand hover:text-ink">
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}

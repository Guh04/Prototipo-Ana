import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "@/components/painel/LoginForm";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false } };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/painel");
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-sand/60 px-5">
      <div className="fade-up w-full max-w-sm rounded-[2rem] border border-line bg-ivory px-7 py-9 text-center shadow-[0_30px_80px_-40px_rgba(60,40,20,0.35)]">
        <Logo className="text-xl" />
        <p className="eyebrow mt-4 text-champagne-dark">Painel</p>
        <h1 className="mt-2 font-serif text-3xl">Bem-vinda de volta</h1>
        <LoginForm />
      </div>
    </main>
  );
}

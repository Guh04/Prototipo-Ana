import Link from "next/link";
import { EventForm } from "@/components/painel/EventForm";

export const metadata = { title: "Novo evento" };

export default function NovoEvento() {
  return (
    <>
      <Link href="/painel" className="text-sm text-taupe hover:text-ink">
        ← Eventos
      </Link>
      <h1 className="mt-3 font-serif text-4xl">Novo evento</h1>
      <p className="mt-1 text-sm text-taupe">Depois de criar, você sobe os vídeos e a capa.</p>
      <div className="mt-6 rounded-3xl border border-line bg-ivory p-5 sm:p-8">
        <EventForm />
      </div>
    </>
  );
}

"use client";

import { useActionState, useState } from "react";
import { saveEvent, type EventFormState } from "@/app/painel/actions";
import { EVENT_TYPES, slugify, suggestCode } from "@/lib/format";

export type EventFormValues = {
  id: string;
  title: string;
  type: string;
  date: string;
  location: string;
  slug: string;
  access_code: string;
  showcase: boolean;
};

const field =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none transition focus:border-champagne focus:ring-4 focus:ring-champagne/15";
const label = "mb-1.5 block text-sm text-ink/80";

export function EventForm({ event }: { event?: EventFormValues }) {
  const isNew = !event;
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEvent, {});
  const [title, setTitle] = useState(event?.title ?? "");
  const [slug, setSlug] = useState(event?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [code, setCode] = useState(event?.access_code ?? "");

  const shownSlug = slugTouched ? slug : slugify(title);

  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="id" value={event?.id ?? ""} />

      <div className="sm:col-span-2">
        <label htmlFor="title" className={label}>Nome do evento</label>
        <input
          id="title"
          name="title"
          required
          placeholder="Ana & Pedro"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            if (isNew && !code && title) setCode(suggestCode(title));
          }}
          className={`${field} font-serif text-xl`}
        />
      </div>

      <div>
        <label htmlFor="type" className={label}>Tipo</label>
        <select id="type" name="type" defaultValue={event?.type ?? "Casamento"} className={field}>
          {EVENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="date" className={label}>Data</label>
        <input id="date" name="date" type="date" required defaultValue={event?.date} className={field} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="location" className={label}>Local <span className="text-taupe">(opcional)</span></label>
        <input
          id="location"
          name="location"
          placeholder="Villa Jardim · Campinas, SP"
          defaultValue={event?.location}
          className={field}
        />
      </div>

      <div>
        <label htmlFor="slug" className={label}>Link da galeria</label>
        <div className="flex items-center rounded-2xl border border-line bg-white pl-4 focus-within:border-champagne focus-within:ring-4 focus-within:ring-champagne/15">
          <span className="text-sm text-taupe">/g/</span>
          <input
            id="slug"
            name="slug"
            value={shownSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
            }}
            placeholder="ana-e-pedro"
            className="w-full rounded-r-2xl bg-transparent py-3 pr-4 pl-0.5 outline-none"
          />
        </div>
        {!isNew && (
          <p className="mt-1.5 text-xs text-taupe">Atenção: mudar o link faz o link antigo parar de funcionar.</p>
        )}
      </div>

      <div>
        <label htmlFor="access_code" className={label}>Código de acesso</label>
        <div className="flex gap-2">
          <input
            id="access_code"
            name="access_code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="ANAPE4821"
            className={`${field} uppercase tracking-[0.15em]`}
          />
          <button
            type="button"
            onClick={() => setCode(suggestCode(title))}
            className="shrink-0 rounded-2xl border border-line px-3 text-xs text-taupe transition hover:border-champagne hover:text-ink"
          >
            Gerar
          </button>
        </div>
        {!isNew && (
          <p className="mt-1.5 text-xs text-taupe">Trocar o código desconecta quem já tinha entrado.</p>
        )}
      </div>

      <label className="flex items-start gap-3 rounded-2xl bg-sand/60 p-4 text-sm sm:col-span-2">
        <input
          type="checkbox"
          name="showcase"
          defaultChecked={event?.showcase}
          className="mt-0.5 size-4 accent-[#9a7a52]"
        />
        <span>
          Mostrar como <strong className="font-medium">galeria de exemplo</strong> na página inicial
          <span className="block text-xs text-taupe">O código fica visível para todos. Use só com autorização do cliente.</span>
        </span>
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-[#f6e3dc] px-4 py-3 text-sm text-[#8a3f2b] sm:col-span-2">
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-7 py-3 text-sm text-ivory transition hover:bg-champagne-dark disabled:opacity-70"
        >
          {pending ? "Salvando…" : isNew ? "Criar evento" : "Salvar alterações"}
        </button>
        {state.saved && !pending && <span className="text-sm text-champagne-dark">✓ Salvo</span>}
      </div>
    </form>
  );
}

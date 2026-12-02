"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { markEventBackup } from "@/app/painel/actions";
import { canSaveToFolder, saveToFolder, splitIntoParts, zipAndSave, type DownloadFile } from "@/lib/zip-download";
import { formatSize } from "@/lib/format";
import { DownloadIcon } from "@/components/icons";

/** Partes maiores que no celular do cliente: o backup é feito no computador. */
const PART_LIMIT = 500 * 1024 * 1024;

const subscribe = () => () => {};

type State =
  | { status: "idle" }
  | { status: "working"; done: number; total: number; part?: number }
  | { status: "done"; where: string }
  | { status: "error"; message: string };

/**
 * Backup de todas as fotos e vídeos originais de um evento.
 * - Chrome/Edge no computador: escolhe uma pasta e salva direto nela (sem .zip).
 * - Outros navegadores: baixa em .zip, por partes.
 * Ao terminar, registra a data do backup no painel.
 */
export function BackupButton({
  eventId,
  slug,
  files,
  lastBackupLabel,
}: {
  eventId: string;
  slug: string;
  files: DownloadFile[];
  lastBackupLabel: string | null;
}) {
  const folderMode = useSyncExternalStore(subscribe, canSaveToFolder, () => false);
  const [state, setState] = useState<State>({ status: "idle" });
  const [savedParts, setSavedParts] = useState<number[]>([]);
  const parts = useMemo(() => splitIntoParts(files, PART_LIMIT), [files]);
  const total = files.reduce((s, f) => s + f.size, 0);
  const busy = state.status === "working";

  async function backupToFolder() {
    setState({ status: "working", done: 0, total: files.length });
    try {
      const ok = await saveToFolder(files, slug, (done) => setState({ status: "working", done, total: files.length }));
      if (!ok) return setState({ status: "idle" });
      await markEventBackup(eventId);
      setState({ status: "done", where: `na pasta “${slug}” que você escolheu` });
    } catch (err) {
      setState({ status: "error", message: err instanceof Error ? err.message : "Falha no backup" });
    }
  }

  async function backupPart(index: number) {
    const part = parts[index];
    setState({ status: "working", done: 0, total: part.files.length, part: part.index });
    try {
      const name = parts.length > 1 ? `backup-${slug}-parte-${part.index}.zip` : `backup-${slug}.zip`;
      await zipAndSave(part.files, name, (done) =>
        setState({ status: "working", done, total: part.files.length, part: part.index }),
      );
      const saved = [...new Set([...savedParts, part.index])];
      setSavedParts(saved);
      if (saved.length === parts.length) {
        await markEventBackup(eventId);
        setState({ status: "done", where: "na pasta Downloads (.zip)" });
      } else {
        setState({ status: "idle" });
      }
    } catch (err) {
      setState({ status: "error", message: err instanceof Error ? err.message : "Falha no backup" });
    }
  }

  if (files.length === 0) {
    return <p className="text-sm text-taupe">Ainda não há fotos ou vídeos para salvar.</p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-taupe">
        Salva uma cópia de <strong className="font-medium text-ink">todos os {files.length} arquivos originais</strong> (
        {formatSize(total)}) no seu computador.{" "}
        {folderMode
          ? "Dica: escolha a pasta do Google Drive no computador para a cópia ir direto para a nuvem."
          : "Os arquivos vêm em .zip; depois é só arrastar para o Google Drive."}
      </p>

      <p className={`text-sm ${lastBackupLabel ? "text-champagne-dark" : "text-[#8a3f2b]"}`}>
        {lastBackupLabel ? `✓ Último backup: ${lastBackupLabel}` : "Nenhum backup feito ainda."}
      </p>

      {folderMode ? (
        <button
          type="button"
          onClick={backupToFolder}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm text-ivory transition hover:bg-champagne-dark disabled:cursor-wait disabled:opacity-80"
        >
          <DownloadIcon className="size-4.5" />
          {state.status === "working" ? `Salvando ${state.done}/${state.total}…` : "Fazer backup numa pasta"}
        </button>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {parts.map((p, i) => {
            const working = state.status === "working" && state.part === p.index;
            const saved = savedParts.includes(p.index);
            return (
              <li key={p.index}>
                <button
                  type="button"
                  onClick={() => backupPart(i)}
                  disabled={busy}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-white/70 px-4 py-3 text-left text-sm transition hover:border-champagne disabled:opacity-60"
                >
                  <span>
                    <span className="block font-medium">{parts.length > 1 ? `Parte ${p.index}` : "Baixar backup (.zip)"}</span>
                    <span className="block text-xs text-taupe">
                      Itens {p.first}–{p.last} · {formatSize(p.size)}
                    </span>
                  </span>
                  <span className="text-xs text-champagne-dark">
                    {working && state.status === "working" ? `${state.done}/${state.total}` : saved ? "✓" : <DownloadIcon className="size-4.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {state.status === "done" && (
        <p role="status" className="rounded-2xl bg-champagne/15 px-4 py-3 text-sm">
          ✓ Backup concluído, salvo {state.where}.
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="rounded-2xl bg-[#f6e3dc] px-4 py-3 text-sm text-[#8a3f2b]">
          {state.message}. Verifique a conexão e tente de novo.
        </p>
      )}
    </div>
  );
}

"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Paperclip, Trash2 } from "lucide-react";
import { DOC_ACCEPT, DOC_BUCKET, DOC_MAX_BYTES, DOC_TYPES, docFileUrl, docMeta, normalizeDocLink } from "@/lib/documents";
import { getBrowserClient } from "@/lib/supabase/client";
import type { DocumentRow } from "@/types/db";

interface Props {
  tournamentId: string;
  matchId: string | null;
  docs: DocumentRow[];
  onChanged: (message: string) => void | Promise<void>;
}

type Mode = "file" | "link";

export default function DocumentsEditor({ tournamentId, matchId, docs, onChanged }: Props) {
  const [mode, setMode] = useState<Mode>("file");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function insertRow(values: { title: string; file_path?: string; link_url?: string }) {
    const sb = getBrowserClient();
    if (!sb) return "Немає зʼєднання з базою";
    const sort = docs.length > 0 ? Math.max(...docs.map((doc) => doc.sort)) + 1 : 0;
    const { error: insertError } = await sb
      .from("tournament_documents")
      .insert({ tournament_id: tournamentId, match_id: matchId, sort, ...values });
    if (!insertError) return "";
    return /does not exist|schema cache|relation/i.test(insertError.message)
      ? "Таблицю документів ще не створено. Виконайте файл migration-005.sql у SQL Editor Supabase."
      : insertError.message;
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    const sb = getBrowserClient();
    if (!file || !sb) return;
    setError("");
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    const contentType = DOC_TYPES[ext];
    if (!contentType) return setError("Дозволені файли: PDF, Word, Excel, JPG, PNG, WEBP. Для інших форматів додайте посилання.");
    if (file.size > DOC_MAX_BYTES) return setError("Файл більший за 10 МБ. Завантажте його в хмару (наприклад, Google Диск) і додайте посилання.");
    setBusy(true);
    const path = `${tournamentId}/${crypto.randomUUID()}.${ext}`;
    const upload = await sb.storage.from(DOC_BUCKET).upload(path, file, { contentType });
    if (upload.error) {
      setBusy(false);
      return setError(/bucket not found/i.test(upload.error.message) ? "Сховище документів не створено. Виконайте migration-005.sql у Supabase." : upload.error.message);
    }
    const fileTitle = title.trim() || file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Документ";
    const problem = await insertRow({ title: fileTitle.slice(0, 120), file_path: path });
    if (problem) {
      await sb.storage.from(DOC_BUCKET).remove([path]);
      setBusy(false);
      return setError(problem);
    }
    setBusy(false);
    setTitle("");
    await onChanged("Файл додано");
  }

  async function addLink(event: FormEvent) {
    event.preventDefault();
    setError("");
    const link = normalizeDocLink(url);
    if (!link) return setError("Некоректне посилання. Воно має починатися з https:// (наприклад, посилання на Google Диск).");
    setBusy(true);
    const host = (() => {
      try {
        return new URL(link).hostname.replace(/^www\./, "");
      } catch {
        return "Посилання";
      }
    })();
    const problem = await insertRow({ title: (title.trim() || host).slice(0, 120), link_url: link });
    setBusy(false);
    if (problem) return setError(problem);
    setTitle("");
    setUrl("");
    await onChanged("Посилання додано");
  }

  async function remove(doc: DocumentRow) {
    if (!window.confirm(`Видалити «${doc.title}»?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("tournament_documents").delete().eq("id", doc.id);
    if (deleteError) return setError(deleteError.message);
    if (doc.file_path) await sb.storage.from(DOC_BUCKET).remove([doc.file_path]);
    setError("");
    await onChanged("Документ видалено");
  }

  return (
    <div className="doc-admin">
      {docs.length > 0 ? (
        <ul className="doc-links">
          {docs.map((doc) => {
            const href = doc.file_path ? docFileUrl(doc.file_path) : (doc.link_url ?? "");
            return (
              <li key={doc.id} className="doc-admin__item">
                <a className="doc-link" href={href} target="_blank" rel="noopener noreferrer">
                  {doc.file_path ? <FileText size={18} aria-hidden="true" /> : <ExternalLink size={18} aria-hidden="true" />}
                  <span className="doc-link__text">
                    <span className="doc-link__title">{doc.title}</span>
                    <span className="doc-link__meta">{docMeta({ filePath: doc.file_path, linkUrl: doc.link_url })}</span>
                  </span>
                </a>
                <button type="button" className="icon-btn" onClick={() => void remove(doc)} aria-label={`Видалити: ${doc.title}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">Документів ще немає.</p>
      )}

      <div className="filter-group" role="group" aria-label="Що додати">
        <button type="button" className={`chip${mode === "file" ? " chip--active" : ""}`} aria-pressed={mode === "file"} onClick={() => setMode("file")}>Файл</button>
        <button type="button" className={`chip${mode === "link" ? " chip--active" : ""}`} aria-pressed={mode === "link"} onClick={() => setMode("link")}>Посилання</button>
      </div>

      <label className="field">
        <span className="field__label">Назва (необов’язково)</span>
        <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Наприклад: Регламент" />
      </label>

      {mode === "file" ? (
        <>
          <input ref={input} type="file" accept={DOC_ACCEPT} hidden onChange={onFile} />
          <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => input.current?.click()}>
            <Paperclip size={18} aria-hidden="true" /> {busy ? "Завантажується…" : "Вибрати файл"}
          </button>
          <p className="muted">PDF, Word, Excel або зображення до 10 МБ. Якщо файл більший або іншого формату, додайте посилання.</p>
        </>
      ) : (
        <form className="stack stack--tight" onSubmit={addLink}>
          <label className="field">
            <span className="field__label">Посилання</span>
            <input value={url} maxLength={500} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive.google.com/..." inputMode="url" />
          </label>
          <button type="submit" className="btn btn--secondary" disabled={busy}>Додати посилання</button>
        </form>
      )}
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
    </div>
  );
}

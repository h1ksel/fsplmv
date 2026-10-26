import { safeHref } from "@/lib/links";
import { supabaseUrl } from "@/lib/supabase/client";

export const DOC_BUCKET = "tournament-docs";
export const DOC_MAX_BYTES = 10 * 1024 * 1024;

export const DOC_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const DOC_ACCEPT = Object.keys(DOC_TYPES).map((ext) => `.${ext}`).join(",");

export function docFileUrl(path: string): string {
  if (!supabaseUrl) return "";
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${DOC_BUCKET}/${path}`;
}

/** Нормалізує посилання: додає https://, дозволяє лише http(s). */
export function normalizeDocLink(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  const href = safeHref(withScheme);
  if (!href || !/^https?:/i.test(href)) return null;
  return href.length <= 500 ? href : null;
}

export function docMeta(doc: { filePath: string | null; linkUrl: string | null }): string {
  if (doc.filePath) {
    const ext = doc.filePath.split(".").pop()?.toUpperCase() ?? "";
    return ext ? `Файл ${ext}` : "Файл";
  }
  try {
    return new URL(doc.linkUrl ?? "").hostname.replace(/^www\./, "");
  } catch {
    return "Посилання";
  }
}

export interface DocItem {
  id: string;
  matchId: string | null;
  title: string;
  href: string;
  meta: string;
  isFile: boolean;
}

export function toDocItems(docs: { id: string; matchId: string | null; title: string; filePath: string | null; linkUrl: string | null }[]): DocItem[] {
  const items: DocItem[] = [];
  for (const doc of docs) {
    const href = doc.filePath ? docFileUrl(doc.filePath) : doc.linkUrl ? safeHref(doc.linkUrl) : null;
    if (!href) continue;
    items.push({ id: doc.id, matchId: doc.matchId, title: doc.title, href, meta: docMeta(doc), isFile: Boolean(doc.filePath) });
  }
  return items;
}

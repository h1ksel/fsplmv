"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import SocialIcon from "@/components/SocialIcon";
import { linkKinds, normalizeLinkUrl } from "@/lib/links";
import { getBrowserClient } from "@/lib/supabase/client";
import type { LinkKind } from "@/types";
import type { SiteLinkRow } from "@/types/db";

function kindInfo(kind: LinkKind) {
  return linkKinds.find((item) => item.value === kind) ?? linkKinds[linkKinds.length - 1];
}

function KindSelect({ value, onChange }: { value: LinkKind; onChange: (value: LinkKind) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as LinkKind)}>
      {linkKinds.map((item) => (
        <option key={item.value} value={item.value}>{item.label}</option>
      ))}
    </select>
  );
}

interface RowProps {
  link: SiteLinkRow;
  index: number;
  total: number;
  onChanged: (message: string) => Promise<void>;
  onMove: (index: number, direction: -1 | 1) => Promise<void>;
  onError: (message: string) => void;
}

function LinkRow({ link, index, total, onChanged, onMove, onError }: RowProps) {
  const [kind, setKind] = useState<LinkKind>(link.kind);
  const [label, setLabel] = useState(link.label);
  const [url, setUrl] = useState(link.url.replace(/^mailto:/, ""));

  async function save() {
    const sb = getBrowserClient();
    if (!sb) return;
    const normalized = normalizeLinkUrl(url, kind);
    if (!normalized) return onError("Некоректне посилання. Дозволені адреси, що починаються з https://, http:// або пошта");
    const { error } = await sb
      .from("site_links")
      .update({ kind, label: label.trim() || kindInfo(kind).label, url: normalized })
      .eq("id", link.id);
    if (error) return onError(error.message);
    await onChanged("Посилання збережено");
  }

  async function remove() {
    if (!window.confirm(`Видалити посилання «${link.label}»?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error } = await sb.from("site_links").delete().eq("id", link.id);
    if (error) return onError(error.message);
    await onChanged("Посилання видалено");
  }

  return (
    <li className="card link-admin">
      <div className="link-admin__head">
        <span className="link-admin__icon"><SocialIcon kind={kind} /></span>
        <span className="link-admin__title">{link.label}</span>
        <div className="link-admin__move">
          <button type="button" className="icon-btn" disabled={index === 0} onClick={() => void onMove(index, -1)} aria-label={`Підняти вище: ${link.label}`}>
            <ArrowUp size={18} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" disabled={index === total - 1} onClick={() => void onMove(index, 1)} aria-label={`Опустити нижче: ${link.label}`}>
            <ArrowDown size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Тип</span>
          <KindSelect value={kind} onChange={setKind} />
        </label>
        <label className="field">
          <span className="field__label">Назва на сайті</span>
          <input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Посилання</span>
        <input value={url} maxLength={500} onChange={(e) => setUrl(e.target.value)} placeholder={kindInfo(kind).placeholder} />
      </label>
      <div className="score-card__actions">
        <button type="button" className="btn btn--secondary btn--small" onClick={save}>Зберегти</button>
        <button type="button" className="btn btn--danger btn--small" onClick={remove}>
          <Trash2 size={16} aria-hidden="true" /> Видалити
        </button>
      </div>
    </li>
  );
}

export default function SiteLinksAdmin() {
  const [links, setLinks] = useState<SiteLinkRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [kind, setKind] = useState<LinkKind>("instagram");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data, error: loadError } = await sb.from("site_links").select("*").order("sort").order("created_at");
    if (loadError) {
      setError(
        /does not exist|schema cache|relation/i.test(loadError.message)
          ? "Таблицю посилань ще не створено. Виконайте файл migration-003.sql у SQL Editor Supabase."
          : loadError.message,
      );
    }
    setLinks((data as SiteLinkRow[]) ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function fail(text: string) {
    setMessage("");
    setError(text);
  }

  async function changed(text: string) {
    setError("");
    setMessage(text);
    await load();
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    if (!sb) return;
    const normalized = normalizeLinkUrl(url, kind);
    if (!normalized) return fail("Некоректне посилання. Дозволені адреси, що починаються з https://, http:// або пошта");
    const sort = links.length > 0 ? Math.max(...links.map((item) => item.sort)) + 1 : 0;
    const { error: insertError } = await sb
      .from("site_links")
      .insert({ kind, label: label.trim() || kindInfo(kind).label, url: normalized, sort });
    if (insertError) return fail(insertError.message);
    setLabel("");
    setUrl("");
    await changed("Посилання додано. Воно з’явилося внизу сайту");
  }

  async function move(index: number, direction: -1 | 1) {
    const sb = getBrowserClient();
    if (!sb) return;
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const order = [...links];
    [order[index], order[target]] = [order[target], order[index]];
    const results = await Promise.all(
      order.map((item, position) => (item.sort === position ? null : sb.from("site_links").update({ sort: position }).eq("id", item.id))),
    );
    const failed = results.find((result) => result && result.error);
    if (failed && failed.error) return fail(failed.error.message);
    await changed("Порядок змінено");
  }

  return (
    <div className="stack">
      <div className="stack stack--tight">
        <h1>Посилання сайту</h1>
        <p className="muted">Ці посилання з іконками показуються внизу кожної сторінки сайту. Порядок тут такий самий, як на сайті.</p>
        {message ? <p className="notice" role="status">{message}</p> : null}
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      </div>

      <form className="card stack form" onSubmit={add}>
        <h2>Нове посилання</h2>
        <div className="form__row">
          <label className="field">
            <span className="field__label">Тип</span>
            <KindSelect value={kind} onChange={setKind} />
          </label>
          <label className="field">
            <span className="field__label">Назва на сайті (необов’язково)</span>
            <input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} placeholder={kindInfo(kind).label} />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Посилання</span>
          <input required value={url} maxLength={500} onChange={(e) => setUrl(e.target.value)} placeholder={kindInfo(kind).placeholder} />
        </label>
        <button type="submit" className="btn btn--primary">Додати посилання</button>
      </form>

      {loaded && links.length === 0 && !error ? <p className="muted">Посилань ще немає. Підвал сайту без них виглядає без блоку соцмереж.</p> : null}

      <ul className="stack stack--tight">
        {links.map((link, index) => (
          <LinkRow
            key={`${link.id}-${link.kind}-${link.label}-${link.url}-${link.sort}`}
            link={link}
            index={index}
            total={links.length}
            onChanged={changed}
            onMove={move}
            onError={fail}
          />
        ))}
      </ul>
    </div>
  );
}

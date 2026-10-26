"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { TournamentStatusBadge } from "@/components/ui";
import { formatLabel } from "@/lib/format";
import { slugify } from "@/lib/admin-utils";
import { useRole } from "./role";
import { getBrowserClient } from "@/lib/supabase/client";
import type { TournamentFormat } from "@/types";
import type { TournamentRow } from "@/types/db";

export default function AdminHome() {
  const router = useRouter();
  const isAdmin = useRole() === "admin";
  const [items, setItems] = useState<TournamentRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [sport, setSport] = useState("");
  const [format, setFormat] = useState<TournamentFormat>("playoff");
  const [season, setSeason] = useState("2026/27");
  const [startDate, setStartDate] = useState("");
  const [allowsDraws, setAllowsDraws] = useState(false);
  const [diffLabel, setDiffLabel] = useState("Різниця м’ячів");

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data } = await sb.from("tournaments").select("*").order("created_at", { ascending: false });
    setItems((data as TournamentRow[]) ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    if (!sb) return;
    setError("");
    const { data, error: insertError } = await sb
      .from("tournaments")
      .insert({
        slug: slugify(name),
        name: name.trim(),
        sport: sport.trim(),
        format,
        season: season.trim(),
        start_date: startDate || null,
        allows_draws: allowsDraws,
        diff_label: diffLabel.trim() || "Різниця м’ячів",
      })
      .select("id")
      .single();
    if (insertError || !data) return setError("Не вдалося створити турнір: " + (insertError?.message ?? ""));
    router.push(`/admin/${data.id}`);
  }

  return (
    <div className="stack">
      <div className="section-heading">
        <h2>Турніри</h2>
        {isAdmin ? (
          <button type="button" className="btn btn--primary btn--small" onClick={() => setCreating((v) => !v)} aria-expanded={creating}>
            <Plus size={16} aria-hidden="true" /> Новий турнір
          </button>
        ) : null}
      </div>

      {isAdmin && creating ? (
        <form className="card stack form" onSubmit={create}>
          <label className="field">
            <span className="field__label">Назва</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Вид спорту</span>
              <input value={sport} onChange={(e) => setSport(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Сезон</span>
              <input value={season} onChange={(e) => setSeason(e.target.value)} />
            </label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Формат</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as TournamentFormat)}>
                {(Object.keys(formatLabel) as TournamentFormat[]).map((key) => (
                  <option key={key} value={key}>{formatLabel[key]}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Дата початку</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Назва різниці в таблиці</span>
              <input value={diffLabel} onChange={(e) => setDiffLabel(e.target.value)} />
            </label>
            <label className="check">
              <input type="checkbox" checked={allowsDraws} onChange={(e) => setAllowsDraws(e.target.checked)} />
              Нічиї можливі
            </label>
          </div>
          {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
          <button type="submit" className="btn btn--primary">Створити турнір</button>
        </form>
      ) : null}

      {loaded && items.length === 0 ? (
        <p className="muted">Турнірів ще немає.</p>
      ) : (
        <ul className="stack stack--tight">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/admin/${item.id}`} className="card admin-item">
                <span className="admin-item__title">{item.name}</span>
                <span className="tournament-card__badges">
                  <TournamentStatusBadge status={item.status} />
                  <span className="badge">{item.is_published ? "Опубліковано" : "Чернетка"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

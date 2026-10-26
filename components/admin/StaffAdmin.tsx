"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { useRole } from "./role";

interface StaffRow {
  user_id: string;
  email: string;
  role: "admin" | "judge";
}

export default function StaffAdmin() {
  const isAdmin = useRole() === "admin";
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data, error: loadError } = await sb.rpc("list_staff");
    if (loadError) {
      setError(
        /could not find|does not exist|schema cache/i.test(loadError.message)
          ? "Функції керування суддями ще не створено. Виконайте файл migration-006.sql у SQL Editor Supabase."
          : loadError.message,
      );
    }
    setStaff((data as StaffRow[]) ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (!isAdmin) return <p className="muted">Ця сторінка доступна лише адміністратору.</p>;

  async function add(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    if (!sb || !email.trim()) return;
    setBusy(true);
    setError("");
    setMessage("");
    const { error: rpcError } = await sb.rpc("add_judge", { p_email: email.trim() });
    setBusy(false);
    if (rpcError) return setError(rpcError.message);
    setEmail("");
    setMessage("Суддю додано. Він може входити на /admin зі своєю поштою й паролем");
    await load();
  }

  async function remove(row: StaffRow) {
    if (!window.confirm(`Прибрати доступ судді ${row.email}?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: rpcError } = await sb.rpc("remove_judge", { p_user: row.user_id });
    if (rpcError) return setError(rpcError.message);
    setError("");
    setMessage("Доступ прибрано");
    await load();
  }

  return (
    <div className="stack">
      <div className="stack stack--tight">
        <h1>Судді</h1>
        <p className="muted">
          Суддя може вводити рахунок матчів, статус, час і показники гравців. Створювати й видаляти турніри, команди, сітку, фото та файли він не може.
        </p>
        {message ? <p className="notice" role="status">{message}</p> : null}
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      </div>

      <form className="card stack form" onSubmit={add}>
        <h2>Додати суддю</h2>
        <p className="muted">
          Спершу створіть обліковий запис у Supabase: Authentication, Users, Add user (пошта й пароль, який ви передасте судді). Потім введіть цю пошту тут.
        </p>
        <label className="field">
          <span className="field__label">Пошта судді</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
        </label>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          <UserPlus size={18} aria-hidden="true" /> Додати суддю
        </button>
      </form>

      {loaded && staff.length === 0 && !error ? <p className="muted">Список порожній.</p> : null}
      <ul className="stack stack--tight">
        {staff.map((row) => (
          <li key={row.user_id} className="card admin-item">
            <span className="admin-item__title">{row.email}</span>
            <span className="tournament-card__badges">
              <span className="badge">{row.role === "admin" ? "Адміністратор" : "Суддя"}</span>
              {row.role === "judge" ? (
                <button type="button" className="icon-btn" onClick={() => void remove(row)} aria-label={`Прибрати суддю ${row.email}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

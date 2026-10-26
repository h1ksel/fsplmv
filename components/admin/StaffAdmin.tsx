"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { useIsOwner, useRole } from "./role";

interface StaffRow {
  user_id: string;
  email: string;
  role: "owner" | "admin" | "judge";
}

export default function StaffAdmin() {
  const isAdmin = useRole() === "admin";
  const isOwner = useIsOwner();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selfId, setSelfId] = useState("");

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
    void getBrowserClient()?.auth.getSession().then(({ data }) => setSelfId(data.session?.user.id ?? ""));
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (!isAdmin) return <p className="muted">Ця сторінка доступна лише адміністратору.</p>;

  // До запуску migration-010 власника ще немає: тоді адміністратори керують, як раніше.
  const ownerExists = staff.some((row) => row.role === "owner");
  const canManageAdmins = isOwner || !ownerExists;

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

  async function changeRole(row: StaffRow, role: "admin" | "judge") {
    const text = role === "admin"
      ? `Зробити ${row.email} адміністратором? Він отримає повний доступ до сайту.`
      : `Зробити ${row.email} суддею? Він втратить доступ до всього, крім рахунків матчів.`;
    if (!window.confirm(text)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: rpcError } = await sb.rpc("set_staff_role", { p_user: row.user_id, p_role: role });
    if (rpcError) {
      return setError(
        /could not find|schema cache|does not exist/i.test(rpcError.message)
          ? "Зміна ролей ще не підключена. Виконайте файл migration-007.sql у SQL Editor Supabase."
          : rpcError.message,
      );
    }
    setError("");
    setMessage(role === "admin" ? "Тепер це адміністратор" : "Тепер це суддя");
    await load();
  }

  async function remove(row: StaffRow) {
    if (!window.confirm(`Прибрати доступ для ${row.email}? Обліковий запис залишиться в Supabase, але до панелі він не зможе увійти.`)) return;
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
          Власник (один, недоторканний) має всі права адміністратора, призначає й знімає адміністраторів, і його ніхто не може змінити чи прибрати. Адміністратор керує лише суддями. Суддя бачить усі турніри (і чернетки). Може: вводити й виправляти рахунок, статус і час матчів; додавати команди й змінювати їхні назви; ставити команди в матчі сітки; додавати, змінювати й видаляти гравців, змінювати їхні показники та назву показника. Також може видаляти команди, створювати й видаляти матчі, сітку, матч за 3 місце та групові матчі. Не може: створювати, публікувати й видаляти турніри, додавати фото й файли регламенту, змінювати посилання сайту й керувати доступом.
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
              <span className="badge">{row.role === "owner" ? "Власник" : row.role === "admin" ? "Адміністратор" : "Суддя"}</span>
              {row.role === "owner" ? (
                <span className="muted">{row.user_id === selfId ? "це ви, недоторканний" : "недоторканний"}</span>
              ) : row.user_id === selfId ? (
                <span className="muted">це ви</span>
              ) : (
                <>
                  {canManageAdmins ? (
                    <button type="button" className="btn btn--secondary btn--small" onClick={() => void changeRole(row, row.role === "admin" ? "judge" : "admin")}>
                      {row.role === "admin" ? "Зробити суддею" : "Зробити адміністратором"}
                    </button>
                  ) : null}
                  {row.role === "judge" || canManageAdmins ? (
                    <button type="button" className="icon-btn" onClick={() => void remove(row)} aria-label={`Прибрати доступ: ${row.email}`}>
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  ) : null}
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

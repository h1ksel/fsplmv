"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import AdminNav from "./AdminNav";
import { OwnerProvider, RoleProvider, type StaffRole } from "./role";

type State = "loading" | "unconfigured" | "anon" | "denied" | "ok";

export default function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("loading");
  const [role, setRole] = useState<StaffRole>("judge");
  const [isOwner, setIsOwner] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return setState("unconfigured");
    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) return setState("anon");
    const { data } = await sb.from("organizers").select("user_id, role").eq("user_id", user.id).maybeSingle();
    // До запуску migration-006 колонки role ще немає: тоді запит без неї.
    if (!data) {
      const legacy = await sb.from("organizers").select("user_id").eq("user_id", user.id).maybeSingle();
      if (legacy.data) setRole("admin");
      return setState(legacy.data ? "ok" : "denied");
    }
    const rawRole = (data as { role?: string }).role;
    setRole(rawRole === "judge" ? "judge" : "admin");
    setIsOwner(rawRole === "owner");
    setState("ok");
  }, []);

  useEffect(() => {
    void check();
    const sb = getBrowserClient();
    const sub = sb?.auth.onAuthStateChange(() => {
      setTimeout(() => void check(), 0);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, [check]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    if (!sb) return;
    setBusy(true);
    setError("");
    const { error: signInError } = await sb.auth.signInWithPassword({ email, password });
    if (signInError) setError("Невірна пошта або пароль");
    setBusy(false);
  }

  async function signOut() {
    await getBrowserClient()?.auth.signOut();
  }

  if (state === "loading") return <p className="muted">Завантаження…</p>;

  if (state === "unconfigured") {
    return (
      <div className="card stack stack--tight">
        <h2 className="h3">Базу даних не підключено</h2>
        <p className="muted">
          Додайте змінні NEXT_PUBLIC_SUPABASE_URL і NEXT_PUBLIC_SUPABASE_ANON_KEY у Vercel та перезберіть сайт.
        </p>
      </div>
    );
  }

  if (state === "anon") {
    return (
      <form className="card stack form form--narrow" onSubmit={signIn}>
        <h2 className="h3">Вхід для організаторів</h2>
        <label className="field">
          <span className="field__label">Електронна пошта</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Пароль</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
        <button type="submit" className="btn btn--primary" disabled={busy}>Увійти</button>
      </form>
    );
  }

  if (state === "denied") {
    return (
      <div className="card stack stack--tight form--narrow">
        <h2 className="h3">Немає доступу</h2>
        <p className="muted">Ваш обліковий запис не додано до списку організаторів.</p>
        <button type="button" className="btn btn--secondary" onClick={signOut}>Вийти</button>
      </div>
    );
  }

  return (
    <div className="stack stack--admin">
      <div className="admin-bar">
        <AdminNav role={role}>
          <button type="button" className="admin-nav__link admin-nav__logout" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> Вийти
          </button>
        </AdminNav>
      </div>
      <OwnerProvider value={isOwner}>
        <RoleProvider value={role}>{children}</RoleProvider>
      </OwnerProvider>
    </div>
  );
}

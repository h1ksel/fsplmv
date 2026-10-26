"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getBrowserClient } from "@/lib/supabase/client";

const StaffContext = createContext(false);

export function useIsStaff(): boolean {
  return useContext(StaffContext);
}

// Дізнаємося, чи відвідувач увійшов як організатор (суддя або адмін), щоб показати кнопки «Керувати».
// Сервер цього не знає: сторінка турніру публічна, тому перевірка йде вже в браузері.
export default function StaffProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState(false);

  useEffect(() => {
    const sb = getBrowserClient();
    if (!sb) return;
    let cancelled = false;
    const check = async () => {
      const { data: sessionData } = await sb.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) return void (!cancelled && setStaff(false));
      const { data } = await sb.from("organizers").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!cancelled) setStaff(Boolean(data));
    };
    void check();
    const sub = sb.auth.onAuthStateChange(() => {
      setTimeout(() => void check(), 0);
    });
    return () => {
      cancelled = true;
      sub.data.subscription.unsubscribe();
    };
  }, []);

  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}

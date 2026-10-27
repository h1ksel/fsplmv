"use client";

import { useEffect } from "react";
import { getBrowserClient } from "@/lib/supabase/client";

export const RETURN_KEY = "fsplmv-login-return";
const MAX_AGE_MS = 15 * 60 * 1000;

/** Запам'ятовує сторінку, з якої користувач почав вхід. */
export function rememberReturnPath() {
  try {
    window.localStorage.setItem(
      RETURN_KEY,
      JSON.stringify({ path: `${window.location.pathname}${window.location.search}`, at: Date.now() }),
    );
  } catch {
    // сховище може бути недоступним
  }
}

/**
 * Після входу через Google повертає користувача на ту сторінку, звідки він почав,
 * навіть якщо Supabase віддав його на головну або іншу адресу сайту.
 */
export default function AuthReturn() {
  useEffect(() => {
    let target = "";
    try {
      const raw = window.localStorage.getItem(RETURN_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { path?: string; at?: number };
      if (!saved.path || !/^\/(?![/\\])[^\\\s]*$/.test(saved.path)) {
        window.localStorage.removeItem(RETURN_KEY);
        return;
      }
      if (!saved.at || Date.now() - saved.at > MAX_AGE_MS) {
        window.localStorage.removeItem(RETURN_KEY);
        return;
      }
      target = saved.path;
    } catch {
      return;
    }

    const here = `${window.location.pathname}${window.location.search}`;
    const comingBack = /access_token=|[?&]code=|error_description=/.test(`${window.location.hash}${window.location.search}`);
    if (!comingBack) return;

    const sb = getBrowserClient();
    void (async () => {
      // Дочекатися, поки клієнт Supabase прочитає токени з адреси та збереже сесію.
      if (sb) await sb.auth.getSession();
      try {
        window.localStorage.removeItem(RETURN_KEY);
      } catch {
        // ignore
      }
      if (target !== here) window.location.replace(target);
      else window.history.replaceState(null, "", here);
    })();
  }, []);

  return null;
}

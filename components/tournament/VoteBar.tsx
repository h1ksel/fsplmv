"use client";

import { LogIn, LogOut } from "lucide-react";
import { useVoting } from "./VotingProvider";

export default function VoteBar({ hasOpenMatches }: { hasOpenMatches: boolean }) {
  const { enabled, loggedIn, email, error, signIn, signOut } = useVoting();
  if (!enabled || !hasOpenMatches) return null;

  return (
    <div className="vote-bar">
      {loggedIn ? (
        <>
          <p className="vote-bar__text">Ви голосуєте як <strong>{email}</strong>. Натисніть на команду, щоб обрати переможця; повторне натискання скасує голос.</p>
          <button type="button" className="btn btn--secondary btn--small" onClick={() => void signOut()}>
            <LogOut size={16} aria-hidden="true" /> Вийти
          </button>
        </>
      ) : (
        <>
          <p className="vote-bar__text">Голосуйте за переможців матчів. Для цього потрібно увійти через Google, інших прав це не дає.</p>
          <button type="button" className="btn btn--primary btn--small" onClick={() => void signIn()}>
            <LogIn size={16} aria-hidden="true" /> Увійти через Google
          </button>
        </>
      )}
      {error ? <p className="notice notice--error vote-bar__error" role="alert">{error}</p> : null}
    </div>
  );
}

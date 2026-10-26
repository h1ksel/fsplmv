"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import type { PlayerRow, TeamRow } from "@/types/db";

interface Props {
  tournamentId: string;
  initialLabel: string;
  teams: TeamRow[];
  notify: (message: string) => void;
}

export default function PlayersPanel({ tournamentId, initialLabel, teams, notify }: Props) {
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [label, setLabel] = useState(initialLabel || "Голи");
  const [names, setNames] = useState("");
  const [teamId, setTeamId] = useState("");
  const [query, setQuery] = useState("");

  const teamNames = useMemo(() => Object.fromEntries(teams.map((team) => [team.id, team.name])), [teams]);

  const load = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const { data, error: loadError } = await sb
      .from("players")
      .select("*")
      .eq("tournament_id", tournamentId)
      .order("name");
    if (loadError) setError(loadError.message);
    setPlayers((data as PlayerRow[]) ?? []);
    setLoaded(true);
  }, [tournamentId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveLabel() {
    const sb = getBrowserClient();
    const value = label.trim() || "Голи";
    if (!sb) return;
    setLabel(value);
    let { error: updateError } = await sb.rpc("set_stat_label", { p_tournament: tournamentId, p_label: value });
    if (updateError && /could not find|schema cache|does not exist/i.test(updateError.message)) {
      // migration-008 ще не виконано: старий спосіб (лише для адміністратора).
      ({ error: updateError } = await sb.from("tournaments").update({ stat_label: value }).eq("id", tournamentId));
    }
    if (updateError) return setError(updateError.message);
    setError("");
    notify("Назву показника збережено");
  }

  async function addPlayers(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    const list = names.split("\n").map((line) => line.trim()).filter(Boolean);
    if (!sb || list.length === 0) return;
    const { error: insertError } = await sb
      .from("players")
      .insert(list.map((name) => ({ tournament_id: tournamentId, team_id: teamId || null, name })));
    if (insertError) return setError(insertError.message);
    setError("");
    setNames("");
    notify(`Додано гравців: ${list.length}`);
    await load();
  }

  async function persistStat(id: string, value: number) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb.from("players").update({ stat: value }).eq("id", id);
    if (updateError) {
      setError(updateError.message);
      await load();
      return;
    }
    setError("");
  }

  function changeStat(id: string, value: number) {
    const next = Math.max(0, value);
    setPlayers((current) => current.map((player) => (player.id === id ? { ...player, stat: next } : player)));
    return next;
  }

  async function removePlayer(player: PlayerRow) {
    if (!window.confirm(`Видалити гравця «${player.name}»?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("players").delete().eq("id", player.id);
    if (deleteError) return setError(deleteError.message);
    setPlayers((current) => current.filter((item) => item.id !== player.id));
    notify("Гравця видалено");
  }

  const needle = query.trim().toLowerCase();
  const visible = players.filter((player) => !needle || player.name.toLowerCase().includes(needle));

  return (
    <section className="card stack form">
      <h2>Найкращі гравці ({players.length})</h2>
      <p className="muted">Ці гравці й показник відображаються на вкладці «Найкращі гравці» на сторінці турніру.</p>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}

      <label className="field">
        <span className="field__label">Назва показника (наприклад, Голи, Очки, Перемоги)</span>
        <input list="stat-labels" value={label} onChange={(e) => setLabel(e.target.value)} onBlur={saveLabel} />
        <datalist id="stat-labels">
          <option value="Голи" />
          <option value="Очки" />
          <option value="Асисти" />
          <option value="Перемоги" />
        </datalist>
      </label>

      <form className="stack stack--tight" onSubmit={addPlayers}>
        <label className="field">
          <span className="field__label">Команда нових гравців</span>
          <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">Без команди</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>{team.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Гравці, кожен з нового рядка</span>
          <textarea rows={4} value={names} onChange={(e) => setNames(e.target.value)} />
        </label>
        <button type="submit" className="btn btn--secondary">Додати гравців</button>
      </form>


      {players.length > 6 ? (
        <label className="field">
          <span className="field__label">Пошук гравця</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      ) : null}

      {loaded && players.length === 0 ? <p className="muted">Гравців ще немає.</p> : null}

      <ul className="player-admin-list">
        {visible.map((player) => (
          <li key={player.id} className="player-admin">
            <div className="player-admin__info">
              <span className="player-admin__name">{player.name}</span>
              <span className="muted">{player.team_id ? teamNames[player.team_id] ?? "–" : "Без команди"}</span>
            </div>
            <div className="stepper stepper--small" role="group" aria-label={`${label}: ${player.name}`}>
              <button
                type="button"
                className="stepper__btn"
                aria-label={`Мінус один: ${player.name}`}
                onClick={() => void persistStat(player.id, changeStat(player.id, player.stat - 1))}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                className="stepper__value"
                inputMode="numeric"
                value={player.stat}
                aria-label={`${label}: ${player.name}`}
                onChange={(e) => changeStat(player.id, Number(e.target.value.replace(/\D/g, "")) || 0)}
                onBlur={() => void persistStat(player.id, player.stat)}
              />
              <button
                type="button"
                className="stepper__btn"
                aria-label={`Плюс один: ${player.name}`}
                onClick={() => void persistStat(player.id, changeStat(player.id, player.stat + 1))}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="icon-btn" onClick={() => removePlayer(player)} aria-label={`Видалити гравця ${player.name}`}>
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

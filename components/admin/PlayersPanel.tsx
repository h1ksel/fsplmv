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
  const [teamFilter, setTeamFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"stat" | "name">("stat");
  const [order, setOrder] = useState<string[]>([]);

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
    const list = (data as PlayerRow[]) ?? [];
    setPlayers(list);
    setOrder([...list].sort((a, b) => b.stat - a.stat || a.name.localeCompare(b.name, "uk")).map((p) => p.id));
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
    setSortBy("name");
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

  async function patchPlayer(id: string, patch: { name?: string; team_id?: string | null }) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb.from("players").update(patch).eq("id", id);
    if (updateError) {
      setError(updateError.message);
      await load();
      return;
    }
    setError("");
    setPlayers((current) => current.map((player) => (player.id === id ? { ...player, ...patch } : player)));
    notify("Збережено");
  }

  function applySort(next: "stat" | "name") {
    setSortBy(next);
    setOrder(
      [...players]
        .sort((a, b) => (next === "stat" ? b.stat - a.stat || a.name.localeCompare(b.name, "uk") : a.name.localeCompare(b.name, "uk")))
        .map((p) => p.id),
    );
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

  async function pickLabel(value: string) {
    setLabel(value);
    const sb = getBrowserClient();
    if (!sb) return;
    let { error: updateError } = await sb.rpc("set_stat_label", { p_tournament: tournamentId, p_label: value });
    if (updateError && /could not find|schema cache|does not exist/i.test(updateError.message)) {
      ({ error: updateError } = await sb.from("tournaments").update({ stat_label: value }).eq("id", tournamentId));
    }
    if (updateError) return setError(updateError.message);
    setError("");
    notify("Показник збережено");
  }

  const needle = query.trim().toLowerCase();
  const rank = new Map(order.map((id, index) => [id, index]));
  const visible = players
    .filter((player) => !needle || player.name.toLowerCase().includes(needle))
    .filter((player) => teamFilter === "all" || (teamFilter === "none" ? !player.team_id : player.team_id === teamFilter))
    .sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
  const presets = ["Голи", "Очки", "Асисти", "Перемоги"];
  const isPreset = presets.includes(label);

  return (
    <section className="card stack form players-admin">
      <h2>Найкращі гравці ({players.length})</h2>
      <p className="muted">
        Це рейтинг гравців турніру: його видно на вкладці «Найкращі гравці» на сайті. Щоб він запрацював — вибери, що рахуємо,
        додай гравців і натискай «+», коли гравець забиває чи набирає очко.
      </p>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}

      <div className="players-step">
        <h3 className="players-step__title"><span className="players-step__num">1</span> Що рахуємо</h3>
        <div className="filter-group" role="group" aria-label="Що рахуємо">
          {presets.map((item) => (
            <button key={item} type="button" className={`chip${label === item ? " chip--active" : ""}`} aria-pressed={label === item} onClick={() => void pickLabel(item)}>
              {item}
            </button>
          ))}
        </div>
        <label className="field">
          <span className="field__label">{isPreset ? "Або своя назва" : "Своя назва (зараз вона на сайті)"}</span>
          <input value={isPreset ? "" : label} placeholder="Наприклад, Сейви" maxLength={30} onChange={(e) => setLabel(e.target.value)} onBlur={(e) => { if (e.target.value.trim()) void saveLabel(); }} />
        </label>
      </div>

      <form className="players-step stack stack--tight" onSubmit={addPlayers}>
        <h3 className="players-step__title"><span className="players-step__num">2</span> Додати гравців</h3>
        <label className="field">
          <span className="field__label">З якої вони команди</span>
          <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">Без команди</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>{team.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Імена — кожне з нового рядка</span>
          <textarea rows={3} value={names} placeholder={"Іван Петренко\nОлег Коваль"} onChange={(e) => setNames(e.target.value)} />
        </label>
        <button type="submit" className="btn btn--primary" disabled={!names.trim()}>Додати</button>
      </form>

      <div className="players-step stack stack--tight">
        <h3 className="players-step__title"><span className="players-step__num">3</span> Ведемо «{label}»</h3>
        {players.length > 1 ? (
          <>
            <div className="filter-group" role="group" aria-label="Сортування">
              <button type="button" className={`chip${sortBy === "stat" ? " chip--active" : ""}`} aria-pressed={sortBy === "stat"} onClick={() => applySort("stat")}>Спочатку лідери</button>
              <button type="button" className={`chip${sortBy === "name" ? " chip--active" : ""}`} aria-pressed={sortBy === "name"} onClick={() => applySort("name")}>За алфавітом</button>
            </div>
            {teams.length > 0 ? (
              <label className="field">
                <span className="field__label">Показати</span>
                <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
                  <option value="all">Усі команди</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                  <option value="none">Без команди</option>
                </select>
              </label>
            ) : null}
          </>
        ) : null}
        {players.length > 6 ? (
          <input type="search" value={query} placeholder="Пошук гравця" aria-label="Пошук гравця" onChange={(e) => setQuery(e.target.value)} />
        ) : null}

        {loaded && players.length === 0 ? <p className="muted">Гравців ще немає — додай їх вище.</p> : null}
        {loaded && players.length > 0 && visible.length === 0 ? <p className="muted">Нікого не знайдено.</p> : null}

        <ul className="player-admin-list">
          {visible.map((player) => (
            <li key={player.id} className="player-admin">
              <div className="player-admin__top">
                <input
                  key={`${player.id}-${player.name}`}
                  className="player-admin__name-input"
                  defaultValue={player.name}
                  maxLength={80}
                  aria-label={`Ім’я гравця ${player.name}`}
                  onBlur={(e) => {
                    const next = e.target.value.trim();
                    if (!next) e.target.value = player.name;
                    else if (next !== player.name) void patchPlayer(player.id, { name: next });
                  }}
                />
                <button type="button" className="icon-btn" onClick={() => removePlayer(player)} aria-label={`Видалити гравця ${player.name}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="player-admin__bottom">
                <select
                  className="player-admin__team"
                  value={player.team_id ?? ""}
                  aria-label={`Команда: ${player.name}`}
                  onChange={(e) => void patchPlayer(player.id, { team_id: e.target.value || null })}
                >
                  <option value="">Без команди</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
                <div className="stepper" role="group" aria-label={`${label}: ${player.name}`}>
                  <button type="button" className="stepper__btn" aria-label={`Мінус один: ${player.name}`} onClick={() => void persistStat(player.id, changeStat(player.id, player.stat - 1))}>
                    <Minus size={20} aria-hidden="true" />
                  </button>
                  <input
                    className="stepper__value"
                    inputMode="numeric"
                    value={player.stat}
                    aria-label={`${label}: ${player.name}`}
                    onChange={(e) => changeStat(player.id, Number(e.target.value.replace(/\D/g, "")) || 0)}
                    onBlur={() => void persistStat(player.id, player.stat)}
                  />
                  <button type="button" className="stepper__btn stepper__btn--plus" aria-label={`Плюс один: ${player.name}`} onClick={() => void persistStat(player.id, changeStat(player.id, player.stat + 1))}>
                    <Plus size={20} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

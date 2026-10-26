"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import { DOC_BUCKET } from "@/lib/documents";
import { PHOTO_BUCKET } from "@/lib/photos";
import { getBrowserClient } from "@/lib/supabase/client";
import { roundTitle, tournamentStatusLabel } from "@/lib/format";
import type { TournamentStatus } from "@/types";
import type { DocumentRow, MatchRow, TeamRow, TournamentRow } from "@/types/db";
import DocumentsEditor from "./DocumentsEditor";
import BracketPanel from "./BracketPanel";
import { useRole } from "./role";
import PhotosPanel from "./PhotosPanel";
import PlayersPanel from "./PlayersPanel";
import SectionTabs, { type SectionTab } from "./SectionTabs";

const sectionTabs: SectionTab[] = [
  { id: "matches", label: "Сітка" },
  { id: "status", label: "Публікація" },
  { id: "teams", label: "Команди" },
  { id: "players", label: "Гравці" },
  { id: "photos", label: "Фото" },
  { id: "docs", label: "Регламент" },
  { id: "about", label: "Про турнір" },
];

function TeamNameField({ team, onSave }: { team: TeamRow; onSave: (team: TeamRow, name: string) => Promise<void> }) {
  const [value, setValue] = useState(team.name);
  return (
    <input
      className="team-name-input"
      value={value}
      maxLength={80}
      aria-label={`Назва команди ${team.name}`}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        const next = value.trim();
        if (next && next !== team.name) void onSave(team, next);
        else setValue(team.name);
      }}
    />
  );
}

export default function TournamentAdmin({ id }: { id: string }) {
  const router = useRouter();
  const isAdmin = useRole() === "admin";
  const [tournament, setTournament] = useState<TournamentRow | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [newTeams, setNewTeams] = useState("");
  const [name, setName] = useState("");
  const [sport, setSport] = useState("");
  const [description, setDescription] = useState("");

  const reload = useCallback(async () => {
    const sb = getBrowserClient();
    if (!sb) return;
    const [t, tm, m, d] = await Promise.all([
      sb.from("tournaments").select("*").eq("id", id).maybeSingle(),
      sb.from("teams").select("*").eq("tournament_id", id).order("created_at"),
      sb.from("matches").select("*").eq("tournament_id", id).order("round").order("position"),
      sb.from("tournament_documents").select("*").eq("tournament_id", id).order("sort").order("created_at"),
    ]);
    if (!t.data) return setState("missing");
    const row = t.data as TournamentRow;
    setTournament(row);
    setName((current) => current || row.name);
    setSport((current) => current || row.sport);
    setDescription((current) => current || row.description);
    setTeams((tm.data as TeamRow[]) ?? []);
    setMatches((m.data as MatchRow[]) ?? []);
    setDocuments((d.data as DocumentRow[]) ?? []);
    setState("ready");
  }, [id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  function notify(text: string) {
    setError("");
    setMessage(text);
  }

  async function update(values: Partial<TournamentRow>, text: string) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb.from("tournaments").update(values).eq("id", id);
    if (updateError) return setError(updateError.message);
    notify(text);
    await reload();
  }

  async function saveInfo(event: FormEvent) {
    event.preventDefault();
    await update({ name: name.trim(), sport: sport.trim(), description: description.trim() }, "Збережено");
  }

  async function addTeams(event: FormEvent) {
    event.preventDefault();
    const sb = getBrowserClient();
    const names = newTeams.split("\n").map((line) => line.trim()).filter(Boolean);
    if (!sb || names.length === 0) return;
    const { error: insertError } = await sb.from("teams").insert(names.map((teamName) => ({ tournament_id: id, name: teamName })));
    if (insertError) return setError(insertError.message);
    setNewTeams("");
    notify(`Додано команд: ${names.length}`);
    await reload();
  }

  async function renameTeam(team: TeamRow, nextName: string) {
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: updateError } = await sb.from("teams").update({ name: nextName }).eq("id", team.id);
    if (updateError) return setError(updateError.message);
    notify("Назву команди змінено");
    await reload();
  }

  async function removeTeam(team: TeamRow) {
    if (!window.confirm(`Видалити команду «${team.name}»?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    const { error: deleteError } = await sb.from("teams").delete().eq("id", team.id);
    if (deleteError) return setError(deleteError.message);
    notify("Команду видалено");
    await reload();
  }

  async function removeTournament() {
    if (!tournament || !window.confirm(`Видалити турнір «${tournament.name}» разом з усіма командами й матчами?`)) return;
    const sb = getBrowserClient();
    if (!sb) return;
    // Спершу прибираємо файли фото зі сховища (якщо виходить), потім сам турнір.
    const photoRows = await sb.from("tournament_photos").select("path").eq("tournament_id", id);
    const paths = ((photoRows.data as { path: string }[] | null) ?? []).map((row) => row.path);
    if (paths.length > 0) await sb.storage.from(PHOTO_BUCKET).remove(paths);
    const docRows = await sb.from("tournament_documents").select("file_path").eq("tournament_id", id);
    const docPaths = ((docRows.data as { file_path: string | null }[] | null) ?? []).map((row) => row.file_path).filter((path): path is string => Boolean(path));
    if (docPaths.length > 0) await sb.storage.from(DOC_BUCKET).remove(docPaths);
    const { error: deleteError } = await sb.from("tournaments").delete().eq("id", id);
    if (deleteError) return setError(deleteError.message);
    router.push("/admin");
  }

  const teamNameById = Object.fromEntries(teams.map((team) => [team.id, team.name]));
  const playoffRoundsCount = Math.max(0, ...matches.filter((item) => item.stage === "playoff").map((item) => item.round));
  const matchDocLabels = [...matches]
    .sort((a, b) => (a.stage === b.stage ? a.round - b.round || a.position - b.position : a.stage === "group" ? -1 : 1))
    .map((match) => {
      const stage = match.stage === "group"
        ? `Тур ${match.round}`
        : match.is_third_place
          ? "Матч за 3 місце"
          : roundTitle(playoffRoundsCount, match.round);
      const home = match.home_team_id ? teamNameById[match.home_team_id] : "Визначиться";
      const away = match.away_team_id ? teamNameById[match.away_team_id] : "Визначиться";
      return { match, title: `${stage}: ${home} — ${away}` };
    });

  if (state === "loading") return <p className="muted">Завантаження…</p>;
  if (state === "missing" || !tournament) return <p className="muted">Турнір не знайдено.</p>;

  return (
    <div className="stack stack--wide">
      <div className="stack stack--tight">
        <Link href="/admin" className="text-link admin-back"><ArrowLeft size={16} aria-hidden="true" /> Усі турніри</Link>
        <h1>{tournament.name}</h1>
        {message ? <p className="notice" role="status">{message}</p> : null}
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      </div>

      <SectionTabs items={isAdmin ? sectionTabs : sectionTabs.filter((tab) => ["matches", "teams", "players"].includes(tab.id))} />

      <div id="matches" className="admin-anchor">
        <BracketPanel key={`${teams.length}-${matches.length}`} tournament={tournament} teams={teams} matches={matches} notify={notify} reload={reload} />
      </div>

      {isAdmin ? (
      <>
      <section id="status" className="card stack form admin-anchor">
        <h2>Публікація і статус</h2>
        <div className="filter-group" role="group" aria-label="Статус турніру">
          {(["upcoming", "live", "finished"] as TournamentStatus[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${tournament.status === item ? " chip--active" : ""}`}
              aria-pressed={tournament.status === item}
              onClick={() => update({ status: item }, "Статус змінено")}
            >
              {tournamentStatusLabel[item]}
            </button>
          ))}
        </div>
        <div className="admin-publish">
          <button
            type="button"
            className={`btn ${tournament.is_published ? "btn--secondary" : "btn--primary"}`}
            onClick={() => update({ is_published: !tournament.is_published }, tournament.is_published ? "Знято з публікації" : "Опубліковано")}
          >
            {tournament.is_published ? "Зняти з публікації" : "Опублікувати"}
          </button>
          {tournament.is_published ? (
            <Link href={`/tournaments/${tournament.slug}`} className="text-link admin-back">
              Відкрити на сайті <ExternalLink size={14} aria-hidden="true" />
            </Link>
          ) : (
            <span className="muted">Зараз турнір бачите тільки ви</span>
          )}
        </div>
      </section>

      </>
      ) : null}

      <section id="teams" className="card stack form admin-anchor">
        <h2>Команди ({teams.length})</h2>
        {teams.length > 0 ? (
          <ul className="team-admin-list">
            {teams.map((team) => (
              <li key={team.id}>
                <TeamNameField key={`${team.id}-${team.name}`} team={team} onSave={renameTeam} />
                <button type="button" className="icon-btn" onClick={() => removeTeam(team)} aria-label={`Видалити команду ${team.name}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <form className="stack stack--tight" onSubmit={addTeams}>
          <label className="field">
            <span className="field__label">Нові команди, кожна з нового рядка</span>
            <textarea rows={4} value={newTeams} onChange={(e) => setNewTeams(e.target.value)} />
          </label>
          <button type="submit" className="btn btn--secondary">Додати команди</button>
        </form>
      </section>

      <div id="players" className="admin-anchor">
        <PlayersPanel tournamentId={tournament.id} initialLabel={tournament.stat_label} teams={teams} notify={notify} />
      </div>

      {isAdmin ? (
      <>
      <div id="photos" className="admin-anchor">
        <PhotosPanel tournamentId={tournament.id} notify={notify} />
      </div>

      <section id="docs" className="card stack form admin-anchor">
        <h2>Регламент турніру</h2>
        <p className="muted">Файл або посилання, яке бачать усі на сторінці турніру в розділі «Огляд». Регламент для окремого матчу додається нижче, у блоці «Регламент матчів».</p>
        <DocumentsEditor
          tournamentId={tournament.id}
          matchId={null}
          docs={documents.filter((doc) => !doc.match_id)}
          onChanged={async (text) => {
            notify(text);
            await reload();
          }}
        />
        {matches.length > 0 ? (
          <div className="stack stack--tight">
            <h3>Регламент матчів</h3>
            <p className="muted">Натисніть на матч, щоб додати або змінити його файл чи посилання.</p>
            {matchDocLabels.map(({ match, title }) => {
              const own = documents.filter((doc) => doc.match_id === match.id);
              return (
                <details key={match.id} className="match-teams">
                  <summary>{title}{own.length > 0 ? ` (${own.length})` : ""}</summary>
                  <DocumentsEditor
                    tournamentId={tournament.id}
                    matchId={match.id}
                    docs={own}
                    onChanged={async (text) => {
                      notify(text);
                      await reload();
                    }}
                  />
                </details>
              );
            })}
          </div>
        ) : null}
      </section>

      <form id="about" className="card stack form admin-anchor" onSubmit={saveInfo}>
        <h2>Про турнір</h2>
        <label className="field">
          <span className="field__label">Назва</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Вид спорту</span>
          <input value={sport} onChange={(e) => setSport(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Опис</span>
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <button type="submit" className="btn btn--secondary">Зберегти</button>
      </form>

      <div className="admin-danger">
        <button type="button" className="btn btn--danger btn--small" onClick={removeTournament}>Видалити турнір</button>
      </div>
      </>
      ) : null}
    </div>
  );
}

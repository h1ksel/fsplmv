"use client";

import { useMemo, useState } from "react";
import { formatDate, formatLabel } from "@/lib/format";
import type { Match, Player, StandingRow, Team, Tournament } from "@/types";
import DocLinks from "@/components/DocLinks";
import type { DocItem } from "@/lib/documents";
import PodiumCard from "./PodiumCard";
import { computePodium, podiumIsComplete } from "@/lib/podium";
import PhotoGallery, { type GalleryItem } from "@/components/PhotoGallery";
import BracketView from "./BracketView";
import MatchesList from "./MatchesList";
import PlayersTable from "./PlayersTable";
import StaffProvider from "./StaffProvider";
import StandingsTable from "./StandingsTable";
import VoteBar from "./VoteBar";
import VotingProvider from "./VotingProvider";

type TabId = "overview" | "bracket" | "matches" | "standings" | "players";

interface Props {
  tournament: Tournament;
  teams: Team[];
  matches: Match[];
  standings: StandingRow[];
  players: Player[];
  photos?: GalleryItem[];
  documents?: DocItem[];
}

const tabLabels: Record<TabId, string> = {
  overview: "Огляд",
  bracket: "Турнірна сітка",
  matches: "Матчі",
  standings: "Таблиця",
  players: "Найкращі гравці",
};

function tabsFor(format: Tournament["format"]): TabId[] {
  if (format === "playoff") return ["overview", "bracket", "matches", "players"];
  if (format === "groups") return ["overview", "matches", "standings", "players"];
  return ["overview", "bracket", "matches", "standings", "players"];
}

export default function TournamentView({ tournament, teams, matches, standings, players, photos = [], documents = [] }: Props) {
  const tabs = tabsFor(tournament.format);
  // Головна вкладка: сітка, якщо вона є; інакше таблиця або матчі; порожній турнір починається з огляду.
  const [active, setActive] = useState<TabId>(() => {
    const hasPlayoff = matches.some((item) => item.stage === "playoff");
    const hasGroup = matches.some((item) => item.stage === "group");
    if (hasPlayoff && tabs.includes("bracket")) return "bracket";
    if (hasGroup && tabs.includes("standings")) return "standings";
    if (matches.length > 0) return "matches";
    return "overview";
  });
  const podium = useMemo(() => computePodium(matches), [matches]);
  const teamNames = useMemo(() => Object.fromEntries(teams.map((team) => [team.id, team.name])), [teams]);
  const tournamentDocs = useMemo(() => documents.filter((doc) => !doc.matchId), [documents]);
  const matchIds = useMemo(() => matches.map((item) => item.id), [matches]);
  const hasOpenMatches = useMemo(
    () => matches.some((item) => item.status === "scheduled" && item.homeTeamId && item.awayTeamId),
    [matches],
  );
  const docsByMatch = useMemo(() => {
    const map: Record<string, DocItem[]> = {};
    for (const doc of documents) if (doc.matchId) (map[doc.matchId] ??= []).push(doc);
    return map;
  }, [documents]);
  const finished = matches.filter((item) => item.status === "finished").length;

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const shift = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!shift) return;
    event.preventDefault();
    const next = tabs[(index + shift + tabs.length) % tabs.length];
    setActive(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  return (
    <StaffProvider>
    <VotingProvider tournamentId={tournament.id} matchIds={matchIds}>
    <div className="stack">
      {podiumIsComplete(podium) ? <PodiumCard podium={podium} teamNames={teamNames} /> : null}
      <div className="tabs-scroll">
        <div className="tabs" role="tablist" aria-label="Розділи турніру">
          {tabs.map((id, index) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              className={`tab${active === id ? " tab--active" : ""}`}
              aria-selected={active === id}
              aria-controls={`panel-${id}`}
              tabIndex={active === id ? 0 : -1}
              onClick={() => setActive(id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {tabLabels[id]}
            </button>
          ))}
        </div>
      </div>

      <div id={`panel-${active}`} role="tabpanel" aria-labelledby={`tab-${active}`}>
        {active === "overview" ? (
          <div className="overview">
            <section className="card stack stack--tight">
              <h2 className="h3">Про турнір</h2>
              <p>{tournament.description}</p>
            </section>
            <section className="card stack stack--tight">
              <h2 className="h3">Основне</h2>
              <dl className="facts">
                <div><dt>Вид спорту</dt><dd>{tournament.sport}</dd></div>
                <div><dt>Формат</dt><dd>{formatLabel[tournament.format]}</dd></div>
                <div><dt>Сезон</dt><dd>{tournament.season}</dd></div>
                <div><dt>Початок</dt><dd>{formatDate(tournament.startDate)}</dd></div>
                {tournament.endDate ? <div><dt>Завершення</dt><dd>{formatDate(tournament.endDate)}</dd></div> : null}
                <div><dt>Команди</dt><dd>{teams.length > 0 ? teams.length : "Не додано"}</dd></div>
                <div><dt>Зіграно матчів</dt><dd>{matches.length > 0 ? `${finished} з ${matches.length}` : "Матчів немає"}</dd></div>
              </dl>
            </section>
            {tournamentDocs.length > 0 ? (
              <section className="card stack stack--tight overview__wide">
                <h2 className="h3">Регламент і документи</h2>
                <DocLinks docs={tournamentDocs} />
              </section>
            ) : null}
            {photos.length > 0 ? (
              <section className="card stack stack--tight overview__wide">
                <h2 className="h3">Фото</h2>
                <PhotoGallery items={photos} />
              </section>
            ) : null}
            {teams.length > 0 ? (
              <section className="card stack stack--tight">
                <h2 className="h3">Учасники</h2>
                <ul className="team-list">
                  {teams.map((team) => (
                    <li key={team.id}>{team.name}</li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : null}
        {active === "bracket" || active === "matches" ? <VoteBar hasOpenMatches={hasOpenMatches} /> : null}
        {active === "bracket" ? <BracketView matches={matches} teamNames={teamNames} docsByMatch={docsByMatch} /> : null}
        {active === "matches" ? <MatchesList matches={matches} teamNames={teamNames} docsByMatch={docsByMatch} /> : null}
        {active === "standings" ? (
          <StandingsTable rows={standings} teamNames={teamNames} rules={tournament.rules} />
        ) : null}
        {active === "players" ? (
          <PlayersTable players={players} teamNames={teamNames} statLabel={tournament.statLabel} />
        ) : null}
      </div>
    </div>
    </VotingProvider>
    </StaffProvider>
  );
}

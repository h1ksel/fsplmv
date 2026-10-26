import { GitBranch } from "lucide-react";
import DocLinks from "@/components/DocLinks";
import type { DocItem } from "@/lib/documents";
import { EmptyState, MatchStatusBadge } from "@/components/ui";
import { formatDate, getWinnerId, roundTitle } from "@/lib/format";
import type { Match } from "@/types";
import ManageLink from "./ManageLink";
import MatchVote from "./MatchVote";

interface Props {
  matches: Match[];
  teamNames: Record<string, string>;
  docsByMatch?: Record<string, DocItem[]>;
}

function BracketMatch({ match, teamNames, docs = [] }: { match: Match; teamNames: Record<string, string>; docs?: DocItem[] }) {
  const winner = getWinnerId(match);
  const rows = [
    { id: match.homeTeamId, score: match.homeScore },
    { id: match.awayTeamId, score: match.awayScore },
  ];
  return (
    <div className="bracket-match">
      {rows.map((row, index) => (
        <div key={index} className={`bracket-match__team${row.id && row.id === winner ? " is-winner" : ""}`}>
          <span className={`bracket-match__name${row.id ? "" : " muted"}`}>
            {row.id ? teamNames[row.id] : "Визначиться"}
          </span>
          <span className="score">{row.score ?? "–"}</span>
        </div>
      ))}
      <div className="bracket-match__foot">
        <span className="muted">{formatDate(match.date, true)}</span>
        <MatchStatusBadge status={match.status} />
      </div>
      <MatchVote match={match} teamNames={teamNames} label={false} />
      {docs.length > 0 ? <DocLinks docs={docs} compact /> : null}
      <ManageLink matchId={match.id} />
    </div>
  );
}

function ByeCard({ teamId, teamNames }: { teamId: string | null; teamNames: Record<string, string> }) {
  return (
    <div className="bracket-match bracket-match--bye">
      <div className="bracket-match__team">
        <span className="bracket-match__name">{teamId ? teamNames[teamId] : "Визначиться"}</span>
      </div>
      <div className="bracket-match__foot">
        <span className="muted">Вільний прохід у наступний раунд</span>
      </div>
    </div>
  );
}

export default function BracketView({ matches, teamNames, docsByMatch = {} }: Props) {
  const playoff = matches.filter((item) => item.stage === "playoff");

  if (playoff.length === 0) {
    return (
      <EmptyState
        icon={<GitBranch size={26} strokeWidth={1.5} />}
        title="Турнірну сітку ще не створено"
        text="Сітка з’явиться, коли організатор додасть учасників і створить матчі плей-оф."
      />
    );
  }

  const thirdPlace = playoff.find((item) => item.isThirdPlace);
  const main = playoff.filter((item) => !item.isThirdPlace);
  const totalRounds = Math.max(...main.map((item) => item.round));
  type Cell = { key: string; match: Match | null; byeTeam: string | null };
  const rounds: Cell[][] = Array.from({ length: totalRounds }, (_, index) => {
    const round = index + 1;
    const real = main.filter((item) => item.round === round);
    const expected = 2 ** (totalRounds - round);
    // У першому раунді можуть бути «вільні проходи»: матчу немає, а команда вже стоїть у другому раунді.
    if (round === 1 && totalRounds > 1 && real.length < expected) {
      return Array.from({ length: expected }, (_, position): Cell => {
        const found = real.find((item) => item.position === position);
        if (found) return { key: found.id, match: found, byeTeam: null };
        const target = main.find((item) => item.round === 2 && item.position === Math.floor(position / 2));
        const team = target ? (position % 2 === 0 ? target.homeTeamId : target.awayTeamId) : null;
        return { key: `bye-${position}`, match: null, byeTeam: team };
      });
    }
    return real.sort((a, b) => a.position - b.position).map((item): Cell => ({ key: item.id, match: item, byeTeam: null }));
  });

  return (
    <div className="stack stack--tight">
    <div className="bracket-scroll" tabIndex={0} role="region" aria-label="Турнірна сітка, прокручується по горизонталі">
      <div className="bracket">
        {rounds.map((roundMatches, roundIndex) => (
          <section key={roundIndex} className="bracket-round" aria-label={roundTitle(totalRounds, roundIndex + 1)}>
            <h3 className="bracket-round__title">{roundTitle(totalRounds, roundIndex + 1)}</h3>
            <div className="bracket-round__slots">
              {roundMatches.map((item, index) => {
                const hasNext = roundIndex < totalRounds - 1;
                const paired = index % 2 === 0 ? index + 1 < roundMatches.length : true;
                const classes = [
                  "bracket-slot",
                  roundIndex > 0 ? "has-prev" : "",
                  hasNext ? "has-next" : "",
                  hasNext && paired ? (index % 2 === 0 ? "is-top" : "is-bottom") : "",
                ].filter(Boolean).join(" ");
                return (
                  <div key={item.key} className={classes}>
                    {item.match ? <BracketMatch match={item.match} teamNames={teamNames} docs={docsByMatch[item.match.id]} /> : <ByeCard teamId={item.byeTeam} teamNames={teamNames} />}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
    {thirdPlace ? (
      <section className="bracket-third" aria-label="Матч за 3 місце">
        <h3 className="bracket-round__title">Матч за 3 місце</h3>
        <BracketMatch match={thirdPlace} teamNames={teamNames} docs={docsByMatch[thirdPlace.id]} />
      </section>
    ) : null}
    </div>
  );
}

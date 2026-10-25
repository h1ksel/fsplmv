import { GitBranch } from "lucide-react";
import { EmptyState, MatchStatusBadge } from "@/components/ui";
import { formatDate, getWinnerId, roundTitle } from "@/lib/format";
import type { Match } from "@/types";

interface Props {
  matches: Match[];
  teamNames: Record<string, string>;
}

function BracketMatch({ match, teamNames }: { match: Match; teamNames: Record<string, string> }) {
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
    </div>
  );
}

export default function BracketView({ matches, teamNames }: Props) {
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
  const rounds = Array.from({ length: totalRounds }, (_, index) =>
    main.filter((item) => item.round === index + 1).sort((a, b) => a.position - b.position),
  );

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
                  <div key={item.id} className={classes}>
                    <BracketMatch match={item} teamNames={teamNames} />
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
        <BracketMatch match={thirdPlace} teamNames={teamNames} />
      </section>
    ) : null}
    </div>
  );
}

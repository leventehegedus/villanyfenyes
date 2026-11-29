import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { usePrefs, useT } from '@/hooks/prefs'
import { formatDay, formatKickoffShort } from '@/lib/format'
import { groupByWeek, weekStart } from '@/lib/schedule'
import type { Match } from '@/lib/schema'
import { isPlayed } from '@/lib/standings'
import { STRIPED_LIST } from '@/components/row-style'
import { cn } from '@/lib/utils'

type RowProps = { match: Match; teamName: (id: string) => string; keep: string; now: Date }

export function MatchRow({ match: m, teamName, keep, now }: RowProps) {
  const t = useT()
  const { prefs } = usePrefs()
  const played = isPlayed(m)
  const when = formatKickoffShort(m.kickoff, prefs.locale, prefs.timeZone) ?? t('noKickoff')
  const future = m.kickoff !== null && Date.parse(m.kickoff) > now.getTime()
  // The page stays behind the match popup (see App): the link carries where it was opened from.
  const location = useLocation()
  const side = (id: string, align: string) => (
    <Link
      to={`/t/${encodeURIComponent(id)}${keep}`}
      className={cn('group/team flex min-w-0 items-center self-stretch py-2', align)}
    >
      <span className="line-clamp-2 min-w-0 underline-offset-2 group-hover/team:underline group-focus-visible/team:underline hyphens-auto">{teamName(id)}</span>
    </Link>
  )
  const score = played ? `${m.homeGoals}:${m.awayGoals}` : future ? t('scheduled') : t('noResult')
  return (
    // The whole row highlights; "!" beats the stripe background that the list sets on even rows.
    <li className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg px-2 text-sm hover:bg-accent! has-focus-visible:bg-accent!">
      {side(m.homeTeamId, 'justify-end text-right')}
      <Link
        to={`/m/${encodeURIComponent(m.id)}${keep}`}
        state={{ background: location }}
        aria-label={t('openMatch', { match: `${teamName(m.homeTeamId)} – ${teamName(m.awayTeamId)}, ${score}, ${when}` })}
        className="flex min-w-16 flex-col items-center py-2"
      >
        {played ? (
          <span className="tabular rounded-md bg-secondary px-2 font-mono font-semibold">{score}</span>
        ) : (
          <span className="text-xs text-muted-foreground">{score}</span>
        )}
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">{when}</span>
      </Link>
      {side(m.awayTeamId, 'justify-start text-left')}
    </li>
  )
}

type GroupProps = Omit<RowProps, 'match'> & { matches: readonly Match[]; title: ReactNode; label: string; id?: string; className?: string }

/** One titled block of match rows: a week of the schedule or a league on the day view. */
export function MatchGroup({ matches, title, label, id, className, ...row }: GroupProps) {
  return (
    <section id={id} className={className} aria-label={label}>
      <h3 className="mb-1 px-2 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <ul className={cn('divide-y divide-border/60', STRIPED_LIST)}>
        {matches.map((m) => (
          <MatchRow key={m.id} match={m} {...row} />
        ))}
      </ul>
    </section>
  )
}

/** Matches grouped by Budapest week (the site publishes no round numbers). */
export function MatchList({
  matches,
  teamName,
  keep,
  newestFirst = false,
  scrollToCurrent = false,
}: Omit<RowProps, 'match' | 'now'> & { matches: readonly Match[]; newestFirst?: boolean; scrollToCurrent?: boolean }) {
  const t = useT()
  const { prefs } = usePrefs()
  const now = new Date()
  const groups = groupByWeek(matches)
  if (newestFirst) groups.reverse()
  const thisWeek = weekStart(now.toISOString())
  const currentKey = groups.find((g) => g.week !== null && g.week >= thisWeek)?.week
  // Jump to this week once when the list first mounts (DOM side effect, not data fetching).
  useEffect(() => {
    if (scrollToCurrent) document.getElementById('current-week')?.scrollIntoView({ block: 'start' })
  }, [scrollToCurrent])
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <MatchGroup
          key={g.week ?? 'none'}
          id={scrollToCurrent && g.week === currentKey ? 'current-week' : undefined}
          className="scroll-mt-32"
          label={g.week ?? t('noKickoff')}
          title={g.week ? t('weekOf', { date: formatDay(`${g.week}T12:00:00Z`, prefs.locale, 'UTC') }) : t('noKickoff')}
          matches={newestFirst ? [...g.matches].reverse() : g.matches}
          teamName={teamName}
          keep={keep}
          now={now}
        />
      ))}
    </div>
  )
}

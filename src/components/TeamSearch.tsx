import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueries } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { EmptyState, ListSkeleton } from '@/components/QueryBoundary'
import { STRIPED_LIST } from '@/components/row-style'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useT } from '@/hooks/prefs'
import { leagueQuery } from '@/hooks/queries'
import { useSelection } from '@/hooks/useSelection'
import { searchTeams } from '@/lib/search'
import { cn } from '@/lib/utils'

const teamHref = (id: string, seasonId: number | null, league: string) => `/t/${encodeURIComponent(id)}?s=${seasonId ?? ''}&l=${league}`

/** Mounted only while the dialog is open, so the league files are loaded on first use. */
function SearchResults({ onClose }: { onClose: () => void }) {
  const t = useT()
  const navigate = useNavigate()
  const { seasons, seasonId, leagues, isCurrent, noData } = useSelection()
  const [text, setText] = useState('')
  const queries = useQueries({ queries: leagues.map((l) => leagueQuery(seasonId, l, isCurrent)) })
  const teams = leagues.flatMap((league, i) => (queries[i]?.data?.teams ?? []).map((x) => ({ id: x.id, name: x.name, league })))
  const hits = searchTeams(teams, text)
  const failed = leagues.filter((_, i) => queries[i]?.isError)
  const pending = !noData && (seasons.isPending || queries.some((q) => q.isPending))

  return (
    <>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const first = hits[0]
          if (!first) return
          onClose()
          void navigate(teamHref(first.id, seasonId, first.league))
        }}
      >
        <Input type="search" enterKeyHint="go" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('searchTeamPlaceholder')} aria-label={t('searchTeamPlaceholder')} className="h-10" />
      </form>
      {failed.length > 0 && <p className="text-xs text-muted-foreground">{t('dayFailed', { leagues: failed.join(', ') })}</p>}
      <div className="min-h-0 overflow-y-auto" aria-live="polite">
        {hits.length > 0 ? (
          <ul className={cn('divide-y divide-border/60', STRIPED_LIST)}>
            {hits.map((h) => (
              <li key={`${h.league}-${h.id}`}>
                <Link to={teamHref(h.id, seasonId, h.league)} onClick={onClose} className="flex items-center justify-between gap-3 px-2 py-2.5 hover:bg-accent focus-visible:bg-accent">
                  <span className="min-w-0 truncate">{h.name}</span>
                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">{h.league}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : pending ? (
          <ListSkeleton rows={3} />
        ) : (
          <EmptyState>{noData ? t('noData') : text.trim() ? t('searchEmpty') : t('searchHint')}</EmptyState>
        )}
      </div>
    </>
  )
}

export function TeamSearch({ className }: { className?: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className={className} aria-label={t('searchTeam')} title={t('searchTeam')}>
          <Search aria-hidden />
        </Button>
      </DialogTrigger>
      {/* Anchored to the top so the on-screen keyboard does not cover the results. */}
      <DialogContent closeLabel={t('close')} className="top-[max(1rem,env(safe-area-inset-top))] flex max-h-[70svh] translate-y-0 flex-col sm:top-24 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('searchTeam')}</DialogTitle>
          <DialogDescription className="sr-only">{t('searchHint')}</DialogDescription>
        </DialogHeader>
        <SearchResults onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

export type TeamHit = { id: string; name: string; league: string }

/** Lower case without accents, so "gyermeklancfu" finds "Gyermekláncfű". */
export const foldText = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** Teams whose name contains every word of the query; names starting with the query come first. */
export function searchTeams(teams: readonly TeamHit[], query: string): TeamHit[] {
  const q = foldText(query)
  if (!q) return []
  const words = q.split(/\s+/)
  const rank = (t: TeamHit) => (foldText(t.name).startsWith(q) ? 0 : 1)
  return teams
    .filter((t) => {
      const name = foldText(t.name)
      return words.every((w) => name.includes(w))
    })
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'hu') || a.league.localeCompare(b.league))
}

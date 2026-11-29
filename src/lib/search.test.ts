import { describe, expect, it } from 'vitest'
import { foldText, searchTeams } from './search'

const teams = [
  { id: '1', name: 'Gyermekláncfűrész', league: 'L1' },
  { id: '2', name: 'Lokomotív MFC', league: 'L1' },
  { id: '3', name: 'FC Lokomotív', league: 'L2A' },
]

describe('searchTeams', () => {
  it('ignores case and Hungarian accents', () => {
    expect(foldText('  ÁRVÍZTŰRŐ ')).toBe('arvizturo')
    expect(searchTeams(teams, 'LANCFURESZ').map((t) => t.id)).toEqual(['1'])
  })

  it('puts names starting with the query first', () => {
    expect(searchTeams(teams, 'loko').map((t) => t.id)).toEqual(['2', '3'])
  })

  it('requires every word, in any order', () => {
    expect(searchTeams(teams, 'mfc loko').map((t) => t.id)).toEqual(['2'])
  })

  it('returns nothing for a blank query or no match', () => {
    expect(searchTeams(teams, '   ')).toEqual([])
    expect(searchTeams(teams, 'xyz')).toEqual([])
  })
})

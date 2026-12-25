import type { Pick } from './types'

// a short note for the picks label: how many of the held stocks are new this week
export function newPickNote(picks: Pick[]): string | null {
  const held = picks.filter(p => p.status === 'new' || p.status === 'kept')
  const fresh = held.filter(p => p.status === 'new').length
  if (!held.length) return null
  return fresh ? `${fresh} new` : 'no changes'
}

import type { GolfDeal } from '../data/types'

// true when the tee time text starts with saturday or sunday, like 'Sat, Dec 6, 7:40 AM'
export function isWeekendDeal(d: Pick<GolfDeal, 'teeTime'>): boolean {
  return /^\s*(sat|sun)/i.test(d.teeTime ?? '')
}

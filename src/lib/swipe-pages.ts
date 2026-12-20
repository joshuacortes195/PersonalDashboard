import { VIEWS, type View } from '../views'

// how far sideways (px) a swipe has to go, and how much more sideways than up or down
export const SWIPE_MIN = 70
export const SWIPE_RATIO = 1.8

// which page a swipe lands on, null when it was too short, too slanted or already at the end
export function swipeTarget(from: View, dx: number, dy: number): View | null {
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return null
  const i = VIEWS.indexOf(from) + (dx < 0 ? 1 : -1)
  return VIEWS[i] ?? null
}

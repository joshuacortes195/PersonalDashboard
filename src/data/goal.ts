// the weekly applications goal, kept on the phone since it's just a personal target
const KEY = 'josh.applyGoal'
export const DEFAULT_GOAL = 5
export const MAX_GOAL = 50

// keeps a goal between 1 and the max, falling back to the default for junk
export function cleanGoal(n: unknown): number {
  const v = Math.round(Number(n))
  if (!Number.isFinite(v) || v < 1) return DEFAULT_GOAL
  return Math.min(v, MAX_GOAL)
}

// reads the saved goal, storage can be blocked so it never throws
export function loadGoal(): number {
  try { return cleanGoal(localStorage.getItem(KEY)) } catch { return DEFAULT_GOAL }
}

// saves the goal for next time
export function saveGoal(n: number) {
  try { localStorage.setItem(KEY, String(n)) } catch { /* storage blocked, the goal just won't stick */ }
}

// how full the ring is, from 0 to 1
export function goalFill(sent: number, goal: number): number {
  return goal > 0 ? Math.min(1, Math.max(0, sent / goal)) : 0
}

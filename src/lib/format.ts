// money like $182.40
export const money = (n: number) => `$${n.toFixed(2)}`

// percent with a sign in front, uses a real minus sign so it lines up
export const signedPct = (n: number, digits = 2) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(digits)}%`

// pads to two digits for the clock and countdown
export const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0')

// turns seconds left into 4d 21:13:05
export function countdown(secondsLeft: number) {
  const s = Math.max(0, secondsLeft)
  return `${Math.floor(s / 86400)}d ${pad2((s % 86400) / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}`
}

// greeting that matches the time of day
export function greeting(date: Date) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

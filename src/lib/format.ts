// money like $182.40
export const money = (n: number) => `$${n.toFixed(2)}`

// percent with a sign in front, uses a real minus sign so it lines up
export const signedPct = (n: number, digits = 2) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(digits)}%`

// pads to two digits for the clock
export const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0')

// greeting that matches the time of day
export function greeting(date: Date) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

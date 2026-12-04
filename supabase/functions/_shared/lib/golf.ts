// pulls the useful bits out of a golfnow hot deal email

export type GolfDeal = {
  course: string | null
  teeTime: string | null
  price: number | null
  originalPrice: number | null
  url: string | null
}

// every dollar amount in the text, like $34 or $34.99
function prices(text: string) {
  return [...text.matchAll(/\$\s?(\d{1,4}(?:\.\d{2})?)/g)].map(m => Number(m[1]))
}

// true when an email looks like it came from golfnow
export function isGolfNow(from: string, subject: string) {
  return /golfnow|teeoff/i.test(from) || /hot deal/i.test(subject)
}

// reads the course, tee time, price and booking link out of the email
export function parseGolfDeal(subject: string, body: string): GolfDeal {
  const text = `${subject}\n${body}`

  // the first link that goes to a golfnow tee time page
  const link = text.match(/https?:\/\/(?:www\.)?(?:golfnow|teeoff)\.com\/[^\s"'<>)]+/i)?.[0] ?? null

  // golfnow writes deals like "at Dos Lagos Golf Course" or "Course: Dos Lagos"
  const course =
    text.match(/course:\s*([^\n]+)/i)?.[1]?.trim() ??
    text.match(/\bat\s+([A-Z][\w'&.\- ]{2,60}?(?:Golf Club|Golf Course|Country Club|Golf Links|Links|GC|CC))/)?.[1]?.trim() ??
    null

  // a time like 7:40 AM, with a day in front of it when there is one
  const teeTime =
    text.match(/((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+[a-z]{3,9}\.?\s+\d{1,2},?\s+)?\d{1,2}:\d{2}\s?(?:am|pm)/i)?.[0]?.trim() ?? null

  // the deal price is the lowest number, the crossed out price is the highest
  const all = prices(text)
  const price = all.length ? Math.min(...all) : null
  const originalPrice = all.length > 1 ? Math.max(...all) : null

  return { course, teeTime, price, originalPrice: originalPrice === price ? null : originalPrice, url: link }
}

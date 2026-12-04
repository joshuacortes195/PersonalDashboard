import { describe, expect, it } from 'vitest'
import { isGolfNow, parseGolfDeal } from './golf.ts'

describe('golf deals', () => {
  // a hot deal written the way golfnow alerts read
  it('pulls course, time, prices and the link', () => {
    const deal = parseGolfDeal(
      'Hot Deal at Dos Lagos Golf Course',
      'Sat, Dec 6, 7:40 AM\nWas $59 now $34\nBook: https://www.golfnow.com/tee-times/facility/1234/tee-time/567?x=1',
    )
    expect(deal.course).toBe('Dos Lagos Golf Course')
    expect(deal.teeTime).toBe('Sat, Dec 6, 7:40 AM')
    expect(deal.price).toBe(34)
    expect(deal.originalPrice).toBe(59)
    expect(deal.url).toBe('https://www.golfnow.com/tee-times/facility/1234/tee-time/567?x=1')
  })

  // an email with nothing to read still comes back safely
  it('handles an email with no details', () => {
    expect(parseGolfDeal('Your weekly golf news', 'nothing here')).toEqual({
      course: null, teeTime: null, price: null, originalPrice: null, url: null,
    })
  })

  // only golfnow mail gets routed to the golf tile
  it('spots golfnow senders', () => {
    expect(isGolfNow('GolfNow <deals@golfnow.com>', 'Tee times near you')).toBe(true)
    expect(isGolfNow('recruiting@company.com', 'Your application')).toBe(false)
  })
})

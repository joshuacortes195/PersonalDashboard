import { describe, expect, it } from 'vitest'
import { accountApp, calendarApp, canvasApp, canvasHome, stockApp, APPS } from './apps'

describe('app links', () => {
  // account names map to their brokerage app
  it('picks the brokerage from the account name', () => {
    expect(accountApp('Robinhood Individual')).toBe(APPS.robinhood)
    expect(accountApp('VANGUARD Roth IRA')).toBe(APPS.vanguard)
    expect(accountApp('Fidelity')).toBeNull()
  })

  // a stock goes to its robinhood page
  it('links a stock to robinhood', () => {
    expect(stockApp('nvda').web).toBe('https://robinhood.com/stocks/NVDA')
  })

  // canvas links swap to the app's address and keep the web one as a fallback
  it('turns canvas links into app links', () => {
    expect(canvasApp('https://school.instructure.com/courses/1/assignments/2')).toEqual({
      name: 'Canvas', app: 'canvas-courses://school.instructure.com/courses/1/assignments/2', web: 'https://school.instructure.com/courses/1/assignments/2',
    })
    expect(canvasApp('#')).toBeNull()
    expect(canvasHome([null, '#', 'https://school.instructure.com/courses/1'])?.web).toBe('https://school.instructure.com/')
  })

  // jan 1 2001 utc is zero for apple calendar
  it('counts calendar time from 2001', () => {
    expect(calendarApp(Date.UTC(2001, 0, 2)).app).toBe('calshow:86400')
  })
})

import { describe, expect, it } from 'vitest'
import { copyThenOpen, isShown, noteCount } from './outreach'
// the same transition table the decide function uses, so the tile's calls are checked against it
import { nextStatus } from '../../supabase/functions/_shared/lib/outreach.ts'

const DAY = 86400_000

// the tile copies and opens from the same tap, then saves the approve with the edited note
describe('copyThenOpen', () => {
  // the clipboard write and the open both start before anything is awaited, then the save runs
  it('copies and opens in the same tick, then approves', async () => {
    const calls: string[] = []
    const run = copyThenOpen({
      note: 'Hi Jane!',
      url: 'https://www.linkedin.com/in/jane',
      copy: async t => { calls.push(`copy:${t}`) },
      approve: async n => { calls.push(`approve:${n}`); return true },
      open: u => calls.push(`open:${u}`),
    })
    // nothing has been awaited yet, so both have already started from the tap
    expect(calls).toEqual(['copy:Hi Jane!', 'open:https://www.linkedin.com/in/jane'])
    const res = await run
    expect(calls).toEqual(['copy:Hi Jane!', 'open:https://www.linkedin.com/in/jane', 'approve:Hi Jane!'])
    expect(res).toEqual({ copied: true, saved: true })
  })

  // a draft with no approve passed only copies and opens, nothing is saved
  it('does not save when no approve is passed', async () => {
    const calls: string[] = []
    await copyThenOpen({ note: 'hi', url: 'https://x.example', copy: async () => { calls.push('copy') }, open: () => calls.push('open') })
    expect(calls).toEqual(['copy', 'open'])
  })

  // a refused clipboard still opens the profile, the save still runs, and the result says what failed
  it('still opens the profile when the copy is refused', async () => {
    const calls: string[] = []
    const res = await copyThenOpen({
      note: 'hi',
      url: 'https://www.linkedin.com/in/x',
      copy: async () => { throw new Error('denied') },
      approve: async () => { calls.push('approve'); return false },
      open: u => calls.push(`open:${u}`),
    })
    expect(calls).toEqual(['open:https://www.linkedin.com/in/x', 'approve'])
    expect(res).toEqual({ copied: false, saved: false })
  })

  // a clipboard that isn't there at all throws straight away, and the profile still opens from the tap
  it('still opens the profile when the clipboard throws at once', async () => {
    const calls: string[] = []
    const res = await copyThenOpen({
      note: 'hi',
      url: 'https://www.linkedin.com/in/y',
      copy: () => { throw new TypeError('no clipboard') },
      open: u => calls.push(`open:${u}`),
    })
    expect(calls).toEqual(['open:https://www.linkedin.com/in/y'])
    expect(res).toEqual({ copied: false, saved: true })
  })
})

// the counter goes red past linkedin's 200
describe('noteCount', () => {
  // exactly 200 is fine, 201 is over
  it('flags a note past 200 characters', () => {
    expect(noteCount('a'.repeat(200))).toEqual({ chars: 200, over: false })
    expect(noteCount('a'.repeat(201))).toEqual({ chars: 201, over: true })
    expect(noteCount('')).toEqual({ chars: 0, over: false })
  })
})

// waiting and approved drafts stay, skipped ones leave, sent ones stay a few days for the follow-up
describe('isShown', () => {
  const now = Date.parse('2026-12-18T12:00:00Z')
  it('keeps the right drafts on the tile', () => {
    expect(isShown('new', null, now)).toBe(true)
    expect(isShown('approved', null, now)).toBe(true)
    expect(isShown('skipped', null, now)).toBe(false)
    expect(isShown('sent', new Date(now - DAY).toISOString(), now)).toBe(true)
    expect(isShown('sent', new Date(now - 4 * DAY).toISOString(), now)).toBe(false)
    expect(isShown('sent', null, now)).toBe(true)
  })
})

// each button on the tile asks the decide function for a move that is allowed from the state the button sits on
describe('tile transitions', () => {
  // skip is shown on new drafts, so new to skipped
  it('skip moves new to skipped', () => {
    expect(nextStatus('new', 'skip')).toBe('skipped')
  })
  // copy and open saves the approve from new, so new to approved
  it('approve moves new to approved', () => {
    expect(nextStatus('new', 'approve')).toBe('approved')
  })
  // mark sent is shown on approved drafts, so approved to sent
  it('sent moves approved to sent', () => {
    expect(nextStatus('approved', 'sent')).toBe('sent')
  })
  // copying an approved draft saves its edited note, so approved to approved
  it('approve on an approved draft stays approved', () => {
    expect(nextStatus('approved', 'approve')).toBe('approved')
  })
})

import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import OutreachTile from './OutreachTile'
import type { OutreachDraft } from '../../data/types'

// one drafted person, the same shape the dashboard loads
const draft = (over: Partial<OutreachDraft> = {}): OutreachDraft => ({
  id: '2026-12-18:jane-doe',
  name: 'Jane Doe',
  title: 'Software Engineer',
  company: 'Acme',
  location: 'Irvine, CA',
  profileUrl: 'https://www.linkedin.com/in/jane-doe',
  groupKind: 'bigtech',
  why: 'works on the search team',
  sources: [],
  note: 'Hi Jane! I am Alex.',
  followup: 'Thanks for connecting, Jane!',
  status: 'new',
  at: '2026-12-18T08:00:00Z',
  decidedAt: null,
  ...over,
})

// the empty state and the counts on a day with nothing queued
describe('OutreachTile', () => {
  // no drafts shows the empty line and a zero count
  it('shows the empty state when nothing is queued', () => {
    const html = renderToStaticMarkup(<OutreachTile drafts={[]} />)
    expect(html).toContain('No one queued today')
    expect(html).toContain('0 to reach out')
  })

  // a new draft shows its name, company, group chip, why line and the counter
  it('shows the person, the group chip, the why line and the note counter', () => {
    const html = renderToStaticMarkup(<OutreachTile drafts={[draft()]} />)
    expect(html).toContain('Jane Doe')
    expect(html).toContain('Software Engineer · Acme')
    expect(html).toContain('big tech')
    expect(html).toContain('works on the search team')
    expect(html).toContain('19/200')
    expect(html).toContain('Copy note &amp; open profile')
    expect(html).toContain('1 to reach out')
  })

  // a note past linkedin's limit turns the counter red and says so
  it('turns the counter red over 200 characters', () => {
    const html = renderToStaticMarkup(<OutreachTile drafts={[draft({ note: 'x'.repeat(230) })]} />)
    expect(html).toContain('230/200')
    expect(html).toContain('text-coral')
    expect(html).toContain('over linkedin’s limit')
  })

  // a sent draft shows the follow-up button, not the note box
  it('shows copy follow-up after a draft is sent', () => {
    const html = renderToStaticMarkup(<OutreachTile drafts={[draft({ status: 'sent', decidedAt: new Date(Date.now() - 3600_000).toISOString() })]} />)
    expect(html).toContain('Copy follow-up')
    expect(html).not.toContain('Note for Jane Doe')
  })

  // skipped drafts are left off the tile
  it('leaves skipped drafts off the list', () => {
    const html = renderToStaticMarkup(<OutreachTile drafts={[draft({ status: 'skipped', decidedAt: '2026-12-18T09:00:00Z' })]} />)
    expect(html).toContain('No one queued today')
    expect(html).not.toContain('Jane Doe')
  })
})

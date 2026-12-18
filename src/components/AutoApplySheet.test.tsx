import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AutoApplyPanel, QUEUED_TEXT } from './AutoApplySheet'
import { RequestRows } from './tiles/AutoApplyTile'
import { sampleClient } from '../lib/auto-apply'
import type { ApplyRequest } from '../lib/auto-apply'
import type { Posting } from '../data/types'

// a posting the sheet opens on
const posting: Posting = { id: 'p1', role: 'Robotics Software Intern', company: 'Acme', location: 'Irvine, CA', url: 'https://boards.greenhouse.io/acme/jobs/1', match: 82, resume: 'CV-Robotics', postedAt: '2026-12-18T00:00:00Z', source: 'greenhouse' }

// the sheet panel drawn on the server, the resume list loads after the first paint so this shows the first state
describe('AutoApplyPanel', () => {
  // the title, the company and the queue button show, and the button is off until a resume is picked
  it('shows the posting, the queue button and a loading picker', () => {
    const html = renderToStaticMarkup(<AutoApplyPanel client={sampleClient} posting={posting} onClose={() => {}} />)
    expect(html).toContain('Robotics Software Intern')
    expect(html).toContain('Acme')
    expect(html).toContain('Loading resumes...')
    expect(html).toContain('Queue Auto Apply')
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Queue Auto Apply/)
  })

  // the queued words say when it's picked up
  it('has the queued message ready', () => {
    expect(QUEUED_TEXT).toBe('Queued. ResumeFit picks it up on its next check (about an hour at most), see Auto Apply below for the result.')
  })
})

// the status list rows with their chips
describe('RequestRows', () => {
  const rows: ApplyRequest[] = [
    { id: 'r1', title: 'SWE Intern', company: 'Acme', status: 'applied', message: null, createdAt: '2026-12-18T12:00:00Z', finishedAt: null },
    { id: 'r2', title: 'ML Intern', company: null, status: 'needs_review', message: 'Upload needed', createdAt: '2026-12-17T12:00:00Z', finishedAt: null },
  ]

  // each row shows its title, company, the chip words and the note
  it('shows each request with its status chip', () => {
    const html = renderToStaticMarkup(<RequestRows rows={rows} />)
    expect(html).toContain('SWE Intern')
    expect(html).toContain('applied')
    expect(html).toContain('needs you')
    expect(html).toContain('Upload needed')
  })
})

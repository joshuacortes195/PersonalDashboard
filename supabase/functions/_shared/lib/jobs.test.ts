import { describe, expect, it } from 'vitest'
import { changeAlert, changeRow, clipText, digestAlert, fromTracker, postingRow, reviewAlert } from './jobs.ts'

describe('jobs', () => {
  // the same change always gets the same id so it's saved once
  it('builds stable change ids', () => {
    const c = { jobId: 'j1', title: 'SWE Intern', company: 'Acme', from: 'applied', to: 'oa', at: '2026-12-04T10:00:00Z' }
    expect(changeRow(c).id).toBe(changeRow({ ...c }).id)
    expect(changeRow(c)).toMatchObject({ job_id: 'j1', from_status: 'applied', to_status: 'oa' })
  })

  // resumefit's tracker reply turns into the summary the sync saves, and a change keeps the same id every run
  it('reads the tracker reply', () => {
    const sum = fromTracker({
      counts: { saved: 3, applied: 2, interview: 1, offer: 0, rejected: 4 },
      changes: [
        { jobId: 'j1', title: 'SWE Intern', company: 'Acme', from: 'applied', to: 'interview', changedAt: '2026-12-04T10:00:00.000Z' },
        // a move the email intake made says so
        { jobId: 'j2', title: 'ML Intern', company: 'Globex', from: 'applied', to: 'oa', source: 'email', changedAt: '2026-12-04T11:00:00.000Z' },
      ],
      deadlines: [{ jobId: 'j1', title: 'SWE Intern', company: 'Acme', kind: 'interview', type: 'Onsite', dueAt: '2026-12-10T17:00:00.000Z' }],
      since: '2026-12-01T00:00:00.000Z',
    })
    expect(sum.counts.applied).toBe(2)
    expect(changeRow(sum.changes[1])).toMatchObject({ to_status: 'oa', source: 'email' })
    expect(sum.deadlines).toEqual([{ jobId: 'j1', title: 'SWE Intern', company: 'Acme', kind: 'interview', type: 'Onsite', dueAt: '2026-12-10T17:00:00.000Z' }])
    // an older reply with no deadlines still works
    expect(fromTracker({ counts: {}, changes: [], since: '' }).deadlines).toEqual([])
    expect(changeRow(sum.changes[0])).toMatchObject({ id: 'j1:interview:2026-12-04T10:00:00.000Z', company: 'Acme', from_status: 'applied', to_status: 'interview', source: 'manual', changed_at: '2026-12-04T10:00:00.000Z' })
  })

  // a long or odd email subject gets cut and cleaned before it lands in a push
  it('caps and cleans the subject in a review push', () => {
    const long = 'Re: ' + 'x'.repeat(200)
    const body = reviewAlert([{ subject: long }]).body
    expect(body).toHaveLength(80)
    expect(body.endsWith('...')).toBe(true)
    expect(clipText('hi\u0007there\nfriend')).toBe('hi there friend')
    expect(clipText('short one')).toBe('short one')
    // bidi overrides and zero-width characters are dropped, so they can't flip or hide text in a push
    expect(clipText('Re:\u202Eevil\u200B\uFEFF ok\u2067x\u2069')).toBe('Re:evil okx')
    expect(reviewAlert([{ subject: 'line one\r\nline two' }]).body).toBe('line one line two')
  })

  // the title and company in a stage push are cleaned and capped too
  it('caps and cleans the job title and company in alerts', () => {
    const long = changeAlert({ title: 'x'.repeat(200), company: 'Acme', to_status: 'interview' })
    expect(long.body).toHaveLength(80 + ' at Acme'.length)
    expect(changeAlert({ title: 'SWE\u202E', company: 'Evil\u200B Co', to_status: 'rejected' })).toMatchObject({ title: 'Update from Evil Co' })
    expect(digestAlert([{ title: 'A\u202E', company: 'Evil\u200B', fit: 90 }])).toMatchObject({ body: 'A at Evil (90%)' })
  })

  // fit is rounded and the resume name kept
  it('maps postings', () => {
    expect(postingRow({ id: 'p', title: 'ML Intern', company: 'Acme', url: 'u', fit: 86.6, bestResume: { id: 'r', name: 'ML-AI' } })).toMatchObject({ fit: 87, best_resume: 'ML-AI', location: null })
  })

  // alert text reads naturally
  it('writes alerts', () => {
    expect(changeAlert({ title: 'Robotics Intern', company: 'Acme', to_status: 'interview' })).toMatchObject({ title: 'Interview!', body: 'Robotics Intern at Acme' })
    expect(changeAlert({ title: 'SWE Intern', company: 'Nintendo', to_status: 'rejected' })).toMatchObject({ title: 'Update from Nintendo' })
    expect(reviewAlert([{ subject: 'About your application' }])).toMatchObject({ title: 'A job email needs a look', body: 'About your application' })
    expect(reviewAlert([{ subject: 'A' }, { subject: 'B' }])).toMatchObject({ title: '2 job emails need a look', body: 'A and 1 more' })
    expect(digestAlert([
      { title: 'A', company: 'X', fit: 86 },
      { title: 'B', company: 'Y', fit: 91 },
    ])).toMatchObject({ title: '2 strong new postings', body: 'B at Y (91%) and 1 more' })
  })
})

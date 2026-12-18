import { describe, expect, it, vi } from 'vitest'
import { applyInputFor, bestResumeId, canAutoApply, invokeClient, queueApply, SAMPLE_RESUMES, sampleClient, type Invoke, type Resume } from './auto-apply'
import type { Posting } from '../data/types'

// a small resume list, the names are the ones resumefit uses
const resumes: Resume[] = [
  { id: 'a1', name: 'SWE', isBase: true, updatedAt: null },
  { id: 'b2', name: 'CV-Robotics', isBase: false, updatedAt: null },
]

// a posting the way the tile gets it
const posting: Posting = { id: 'p1', role: 'Robotics Software Intern', company: 'Acme', location: 'Irvine, CA', url: 'https://boards.greenhouse.io/acme/jobs/1', match: 82, resume: 'CV-Robotics', postedAt: '2026-12-18T00:00:00Z', source: 'greenhouse' }

// the best resume preselect, matched on the name the posting carries
describe('bestResumeId', () => {
  // the posting's resume name picks the matching resume
  it('picks the resume whose name matches the posting', () => {
    expect(bestResumeId(resumes, 'CV-Robotics')).toBe('b2')
  })

  // case and extra spaces don't stop a match
  it('matches on the name without caring about case or extra spaces', () => {
    expect(bestResumeId(resumes, '  cv-robotics ')).toBe('b2')
    expect(bestResumeId(resumes, 'swe')).toBe('a1')
  })

  // hyphens and underscores count as spaces, so the three spellings match each other
  it('treats hyphens, underscores and spaces as the same separator', () => {
    const named: Resume[] = [{ id: 'c3', name: 'CV Robotics', isBase: false, updatedAt: null }]
    expect(bestResumeId(named, 'CV-Robotics')).toBe('c3')
    expect(bestResumeId(named, 'cv_robotics')).toBe('c3')
    expect(bestResumeId(resumes, 'CV Robotics')).toBe('b2')
  })

  // no name, or a name that isn't in the list, preselects nothing
  it('preselects nothing when there is no name or no match', () => {
    expect(bestResumeId(resumes, null)).toBeNull()
    expect(bestResumeId(resumes, 'ML-AI')).toBeNull()
    expect(bestResumeId([], 'SWE')).toBeNull()
  })
})

// the posting turns into the body the edge function expects
describe('applyInputFor', () => {
  it('sends the link, the title, the company and the picked resume', () => {
    expect(applyInputFor(posting, 'b2')).toEqual({ url: posting.url, title: 'Robotics Software Intern', company: 'Acme', resumeId: 'b2' })
  })
})

// a mocked invoke so the flow runs without a network
describe('invokeClient with a mocked invoke', () => {
  // the resume list comes back from the edge function under its resumes key
  it('loads resumes through the auto-apply action', async () => {
    const invoke = vi.fn<Invoke>(async () => ({ data: { ok: true, resumes }, error: null }))
    const list = await invokeClient(invoke).resumes()
    expect(invoke).toHaveBeenCalledWith({ action: 'resumes' })
    expect(list).toEqual(resumes)
  })

  // a queued posting sends the apply body and gives back the request id
  it('queues a posting and returns its id', async () => {
    const invoke = vi.fn<Invoke>(async () => ({ data: { ok: true, id: 'req-1', status: 'queued' }, error: null }))
    const sent = await queueApply(invokeClient(invoke), applyInputFor(posting, 'b2'))
    expect(invoke).toHaveBeenCalledWith({ action: 'apply', url: posting.url, title: 'Robotics Software Intern', company: 'Acme', resumeId: 'b2' })
    expect(sent).toEqual({ ok: true, id: 'req-1' })
  })

  // resumefit's own error text reaches the sheet, not a generic one
  it('passes resumefit error text back when the function answers with an error', async () => {
    const context = new Response(JSON.stringify({ ok: false, error: 'Daily limit reached (25 a day)' }), { status: 429 })
    const invoke = vi.fn<Invoke>(async () => ({ data: null, error: { context } }))
    const sent = await queueApply(invokeClient(invoke), applyInputFor(posting, 'b2'))
    expect(sent).toEqual({ ok: false, error: 'Daily limit reached (25 a day)' })
  })

  // a reply with no context and no text falls back to a plain message
  it('falls back to a plain message when nothing readable came back', async () => {
    const invoke = vi.fn<Invoke>(async () => ({ data: null, error: new Error('network down') }))
    const sent = await queueApply(invokeClient(invoke), applyInputFor(posting, 'b2'))
    expect(sent).toEqual({ ok: false, error: "Couldn't reach auto apply, try again" })
  })

  // a body that says ok false with a message is treated as an error too
  it('treats ok false in the body as a failed call', async () => {
    const invoke = vi.fn<Invoke>(async () => ({ data: { ok: false, error: 'Auto apply is off' }, error: null }))
    await expect(invokeClient(invoke).requests()).rejects.toThrow('Auto apply is off')
  })
})

// the sample client gives fake resumes that line up with the sample postings
describe('sampleClient', () => {
  it('gives sample resumes whose names match the sample postings', async () => {
    const list = await sampleClient.resumes()
    expect(list.map(r => r.name)).toEqual(SAMPLE_RESUMES.map(r => r.name))
    expect(bestResumeId(list, 'CV-Robotics')).not.toBeNull()
  })
})

// the https check the postings tile uses to hide the button
describe('canAutoApply', () => {
  it('allows a public https link and hides the rest', () => {
    expect(canAutoApply('https://boards.greenhouse.io/acme/jobs/1')).toBe(true)
    expect(canAutoApply('http://boards.greenhouse.io/acme/jobs/1')).toBe(false)
    expect(canAutoApply('#')).toBe(false)
    expect(canAutoApply('https://intranet/x')).toBe(false)
  })
})

// long names, titles and companies are cut to 200 before they go out or show up
describe('length caps', () => {
  it('caps the title and company in the queue input', () => {
    const long = { ...posting, role: 'x'.repeat(260), company: 'y'.repeat(260) }
    const input = applyInputFor(long, 'b2')
    expect(input.title).toHaveLength(200)
    expect(input.company).toHaveLength(200)
  })
  it('caps resume names and request titles on the way in', async () => {
    const invoke = vi.fn<Invoke>(async (body: object) =>
      'action' in body && (body as { action: string }).action === 'resumes'
        ? { data: { ok: true, resumes: [{ id: 'a1', name: 'n'.repeat(300), isBase: false, updatedAt: null }] }, error: null }
        : { data: { ok: true, requests: [{ id: 'r', title: 't'.repeat(300), company: 'c'.repeat(300), status: 'queued', message: null, createdAt: null, finishedAt: null }] }, error: null },
    )
    const client = invokeClient(invoke)
    expect((await client.resumes())[0].name).toHaveLength(200)
    const [row] = await client.requests()
    expect(row.title).toHaveLength(200)
    expect(row.company).toHaveLength(200)
  })
})

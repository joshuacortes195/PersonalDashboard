import { describe, expect, it } from 'vitest'
import { parseJobLink } from './job-link'

describe('pasted job links', () => {
  it('takes the company from a job board path and the role from the slug', () => {
    expect(parseJobLink('https://jobs.lever.co/acme/software-engineer-intern')).toEqual({
      url: 'https://jobs.lever.co/acme/software-engineer-intern', company: 'Acme', role: 'Software Engineer Intern',
    })
  })

  it('uses the site name for a company careers page', () => {
    const job = parseJobLink('https://careers.example.com/jobs/ml-intern-summer')
    expect(job?.company).toBe('Example')
    expect(job?.role).toBe('Ml Intern Summer')
  })

  it('finds the link inside other text and drops the hash', () => {
    expect(parseJobLink('check this out https://example.com/careers/data-intern#apply thanks')?.url).toBe('https://example.com/careers/data-intern')
  })

  it('leaves the role empty when the path has none', () => {
    expect(parseJobLink('https://example.com/')?.role).toBe('')
  })

  it('refuses anything that is not a safe https link', () => {
    expect(parseJobLink('hello')).toBeNull()
    expect(parseJobLink('http://example.com/job')).toBeNull()
    expect(parseJobLink('https://localhost/job')).toBeNull()
    expect(parseJobLink('https://user:pw@example.com/job')).toBeNull()
  })
})

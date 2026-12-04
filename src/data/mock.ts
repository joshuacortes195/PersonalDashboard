import type { DashboardData } from './types'

// a time some hours or days from now, so the sample deadlines always look fresh
const fromNow = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString()

// fake data so the ui works before any api is hooked up
export const mock: DashboardData = {
  isSample: true,
  location: 'Corona',
  tempF: 58,
  pipeline: { applied: 18, oa: 3, interview: 1, offer: 0, closed: 4 },
  mail: [
    { id: 'm1', company: '[Company]', subject: 'Online assessment invite', stage: 'oa', receivedAt: fromNow(-2) },
    { id: 'm2', company: '[Company]', subject: 'Application received', stage: 'applied', receivedAt: fromNow(-26) },
    { id: 'm3', company: '[Company]', subject: 'Update on your application', stage: 'closed', receivedAt: fromNow(-72) },
  ],
  postings: [
    { id: 'p1', role: 'Software Engineering Intern', company: '[Company]', location: 'Irvine, CA', url: '#', match: 86, resume: 'SWE', postedAt: fromNow(-3) },
    { id: 'p2', role: 'Robotics Software Intern', company: '[Company]', location: 'San Diego, CA', url: '#', match: 82, resume: 'CV-Robotics', postedAt: fromNow(-5) },
    { id: 'p3', role: 'Machine Learning Intern', company: '[Company]', location: 'Remote', url: '#', match: 74, resume: 'ML-AI', postedAt: fromNow(-20) },
    { id: 'p4', role: 'Backend Engineer Intern', company: '[Company]', location: 'Los Angeles, CA', url: '#', match: 69, resume: 'Backend', postedAt: fromNow(-22) },
    { id: 'p5', role: 'Computer Vision Intern', company: '[Company]', location: 'Pasadena, CA', url: '#', match: 65, resume: 'CV-Robotics', postedAt: fromNow(-30) },
  ],
  holdings: [
    { ticker: 'NVDA', price: 182.4, prevClose: 178.65, note: 'earnings soon' },
    { ticker: 'AMD', price: 151.2, prevClose: 150.0 },
    { ticker: 'AMZN', price: 221.7, prevClose: 222.59 },
    { ticker: 'QCOM', price: 168.9, prevClose: 168.39 },
    { ticker: 'TSLA', price: 341.5, prevClose: 347.06, note: 'high volume' },
    { ticker: 'AAPL', price: 236.1, prevClose: 234.92 },
  ],
  signal: {
    ticker: 'NVDA',
    horizonDays: 5,
    probUp: 0.58,
    threshold: 0.65,
    sentiment: 0.31,
    headlines: 42,
    paperPnlPct: 1.4,
    summary: 'Momentum and headlines lean up, but the move is small next to normal weekly swings. Below your threshold, so no trade.',
  },
  calendar: [
    { id: 'c1', time: '9:00', title: 'Class', kind: 'class' },
    { id: 'c2', time: '1:00', title: 'Ormco shift', kind: 'work' },
    { id: 'c3', time: '6:30', title: 'Muay Thai', kind: 'gym' },
    { id: 'c4', time: 'Due', title: 'Database project sprint', kind: 'due' },
  ],
  deadline: { title: 'OA closes in', detail: '[Company] · SWE Intern', dueAt: fromNow(4 * 24 + 21.2) },
  servers: [
    { name: 'ATM10', online: true, detail: '3 online' },
    { name: 'Pi Bedrock', online: true, detail: 'up' },
    { name: 'Portfolio', online: true, detail: 'live' },
  ],
}

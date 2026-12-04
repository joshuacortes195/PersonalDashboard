import { mock } from './mock'
import type { DashboardData } from './types'

// gets everything the dashboard shows
// right now it hands back the sample data after a short wait, each piece gets swapped for a real api later
export async function loadDashboard(): Promise<DashboardData> {
  await new Promise(r => setTimeout(r, 300))
  return structuredClone(mock)
}

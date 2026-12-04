// shapes strava activities into rows and adds up the week

export type StravaActivity = {
  id: number
  name: string
  sport_type?: string
  type?: string
  distance: number
  moving_time: number
  start_date: string
  manual?: boolean
}

// an activity as a row
export function activityRow(a: StravaActivity) {
  return {
    id: a.id,
    sport: a.sport_type ?? a.type ?? 'Workout',
    name: a.name,
    distance_m: a.distance,
    moving_s: a.moving_time,
    started_at: a.start_date,
    manual: !!a.manual,
  }
}

// meters to miles
export const miles = (m: number) => m / 1609.344

import { createContext } from 'react'

// the quiet 'updated 2 days ago' line a tile shows when its data has gone stale, set from outside
export const StaleHint = createContext<string | null>(null)

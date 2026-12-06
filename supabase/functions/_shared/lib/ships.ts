// shared bits for the go button on waiting ships

// how long a go stays good, github has to pick it up inside this window or the button comes back
export const GO_WINDOW_MS = 90 * 60 * 1000

// a full git commit id
export const isSha = (sha: unknown): sha is string => typeof sha === 'string' && /^[0-9a-f]{40}$/.test(sha)

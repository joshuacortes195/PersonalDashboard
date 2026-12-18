import type { OutreachDraft } from './types'

// linkedin's connection note limit, the tile warns past this
export const LINKEDIN_NOTE = 200

// the most the database keeps for one note, the textarea stops here
export const NOTE_MAX = 300

// sent drafts stay on the tile this long so the follow-up button is still there
const SENT_SHOWN_MS = 3 * 86400_000

// the three things the tile can save for a draft
export type OutreachAction = 'approve' | 'skip' | 'sent'

// how many characters a note has and whether it's past linkedin's limit
export const noteCount = (note: string) => ({ chars: note.length, over: note.length > LINKEDIN_NOTE })

// short names for the group chips
export const GROUP_LABEL: Record<OutreachDraft['groupKind'], string> = { applied: 'applied', cbu: 'cbu', socal: 'socal', bigtech: 'big tech' }

// a draft stays on the tile while it's waiting or approved, and sent ones stay a few days for the follow-up
export function isShown(status: OutreachDraft['status'], decidedAt: string | null, now: number): boolean {
  if (status === 'new' || status === 'approved') return true
  if (status !== 'sent') return false
  return !decidedAt || now - new Date(decidedAt).getTime() < SENT_SHOWN_MS
}

// copies the note and opens the profile from the same tap, then saves the approve with the edited note.
// the clipboard write and the open start in the same tick so the popup isn't blocked, the save waits for both
export async function copyThenOpen(args: {
  note: string
  url: string
  copy: (text: string) => Promise<void>
  // passed for a new or approved draft, so the edited note gets saved
  approve?: (note: string) => Promise<boolean>
  open: (url: string) => void
}): Promise<{ copied: boolean; saved: boolean }> {
  // a clipboard that refuses, or isn't there at all, still lets the profile open
  let copying: Promise<boolean>
  try {
    copying = Promise.resolve(args.copy(args.note)).then(() => true, () => false)
  } catch {
    copying = Promise.resolve(false)
  }
  args.open(args.url)

  const copied = await copying
  let saved = true
  if (args.approve) {
    try {
      saved = await args.approve(args.note)
    } catch {
      saved = false
    }
  }
  return { copied, saved }
}

import type { MouseEvent, ReactNode } from 'react'
import type { AppTarget } from '../lib/apps'

// true on an iphone or ipad, newer ipads say they're a mac but have touch
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

// tries the phone app first, and if the page is still showing a moment later (no app), opens the website instead
function launch(target: AppTarget) {
  let left = false
  const away = () => { if (document.visibilityState === 'hidden') left = true }
  document.addEventListener('visibilitychange', away)
  window.location.href = target.app!
  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', away)
    if (!left && target.web) window.location.href = target.web
  }, 1500)
}

// hide drops it completely when there's nowhere to go, instead of showing the content unlinked
type Props = { to: AppTarget | null; className?: string; label?: string; hide?: boolean; children: ReactNode }

// a link that opens another app, it's just plain content when there's nowhere to go on this device
export default function AppLink({ to, className, label, hide, children }: Props) {
  const ios = typeof navigator !== 'undefined' && isIOS()
  if (!to || (!to.web && !(ios && to.app))) return hide ? null : <span className={className}>{children}</span>

  // on the phone an app address goes through launch, everything else is a normal new-tab link
  const onClick = (e: MouseEvent) => {
    e.stopPropagation()
    if (ios && to.app) {
      e.preventDefault()
      launch(to)
    }
  }
  return (
    <a href={to.web ?? to.app} target="_blank" rel="noreferrer" onClick={onClick} aria-label={label} className={className}>
      {children}
    </a>
  )
}

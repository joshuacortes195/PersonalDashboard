import type { MouseEvent, ReactNode } from 'react'
import type { AppTarget } from '../lib/apps'

// true on an iphone or ipad, newer ipads say they're a mac but have touch
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

// hide drops it completely when there's nowhere to go, instead of showing the content unlinked
type Props = { to: AppTarget | null; className?: string; label?: string; hide?: boolean; press?: boolean; children: ReactNode }

// a link to another app: the app itself on the phone (never the website), the website on a laptop
export default function AppLink({ to, className, label, hide, press, children }: Props) {
  const ios = typeof navigator !== 'undefined' && isIOS()
  const href = ios ? (to?.app ?? to?.web) : to?.web
  if (!to || !href) return hide ? null : <span className={className}>{children}</span>

  // app addresses open in place so ios hands them straight to the app, websites open in a new tab
  const isApp = href === to.app
  // keeps a tap from also triggering the tile underneath, like the due dates calendar
  const onClick = (e: MouseEvent) => e.stopPropagation()
  return (
    // press turns on the kit's press pulse for links that look like buttons
    <a href={href} target={isApp ? undefined : '_blank'} rel="noreferrer" onClick={onClick} aria-label={label} className={`shrink-0 ${className ?? ''}`} data-press={press || undefined}>
      {children}
    </a>
  )
}

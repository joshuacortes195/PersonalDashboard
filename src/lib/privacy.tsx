import type { ReactNode } from 'react'
import { useHidden } from './privacy-context'

// wraps a dollar amount so it blurs until i tap the eye button
export function Private({ children, className }: { children: ReactNode; className?: string }) {
  const hidden = useHidden()
  return (
    <span
      className={`inline-block transition-[filter] duration-300 ${hidden ? 'select-none blur-[7px]' : ''} ${className ?? ''}`}
      aria-label={hidden ? 'hidden amount' : undefined}
    >
      <span aria-hidden={hidden}>{children}</span>
    </span>
  )
}

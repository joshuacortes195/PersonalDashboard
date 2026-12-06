import type { ComponentType, ReactNode } from 'react'

// the soft message a tile shows when it has nothing yet: a small faded icon beside the words
export default function EmptyNote({ icon: Icon, children }: { icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean; className?: string }>; children: ReactNode }) {
  return (
    <p className="relative m-0 flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-soft">
      <Icon size={16} aria-hidden className="mt-0.5 shrink-0 opacity-60" />
      <span>{children}</span>
    </p>
  )
}

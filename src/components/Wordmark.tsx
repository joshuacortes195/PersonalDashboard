// the josh.hq logo, each letter in its own span so the intro can animate them one by one.
// home marks the one in the menu, where the big logo flies to
export default function Wordmark({ className = '', home = false }: { className?: string; home?: boolean }) {
  return (
    <div role="img" aria-label="josh.hq" data-home={home || undefined} className={`w-fit font-bold tracking-[-0.03em] ${className}`}>
      {'josh'.split('').map((c, i) => (
        <span key={i} data-letter className="inline-block" aria-hidden="true">{c}</span>
      ))}
      <span data-dot className="inline-block text-gold" aria-hidden="true">.</span>
      {'hq'.split('').map((c, i) => (
        <span key={i} data-letter className="inline-block" aria-hidden="true">{c}</span>
      ))}
    </div>
  )
}

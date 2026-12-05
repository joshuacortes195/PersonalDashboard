// the josh.hq logo, each letter in its own span so the intro can animate them one by one
export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <div className={`font-bold tracking-[-0.03em] ${className}`} aria-label="josh.hq">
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

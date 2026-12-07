// a few soft glass boxes that hold the page's place while the first load finishes
export default function LoadingTiles() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Loading your dashboard</span>
      {/* the greeting line */}
      <div aria-hidden="true" className="hush mb-2 h-9 w-48 rounded-full bg-white/[0.08]" />
      {/* two rows of placeholder tiles, the same shape the real ones have */}
      <div aria-hidden="true" className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="glass hush col-span-2 flex h-36 flex-col gap-3 rounded-[24px] p-[18px] md:col-span-1" style={{ animationDelay: `${i * 0.2}s` }}>
            <div className="h-4 w-24 rounded-full bg-white/[0.1]" />
            <div className="h-3 w-4/5 rounded-full bg-white/[0.07]" />
            <div className="h-3 w-3/5 rounded-full bg-white/[0.07]" />
          </div>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { FileText, X } from 'lucide-react'
import Tile from '../Tile'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'
import { parseMarkdown, type Inline } from '../../lib/markdown'
import { FocusStage } from '../../ui'
import type { Report } from '../../data/types'

// "Dec 6" from "2026-12-06", read at noon so the day never slips across time zones
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// draws the bold, code and link pieces of one line
function Line({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.kind === 'bold' ? <strong key={i} className="font-semibold text-ink">{p.text}</strong>
        : p.kind === 'code' ? <code key={i} className="rounded bg-white/10 px-1 font-mono text-[12px]">{p.text}</code>
        : p.kind === 'link' ? <a key={i} href={p.href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">{p.text}</a>
        : <span key={i}>{p.text}</span>,
      )}
    </>
  )
}

// the whole report, laid out for reading on a phone
function Body({ text }: { text: string }) {
  const out: ReactNode[] = parseMarkdown(text).map((b, i) => {
    switch (b.kind) {
      // section headings
      case 'heading':
        return b.level === 1
          ? <h3 key={i} className="m-0 mt-2 text-lg font-semibold text-ink"><Line parts={b.text} /></h3>
          : <h4 key={i} className="eyebrow m-0 mt-4"><Line parts={b.text} /></h4>
      // a list of findings
      case 'list': {
        const List = b.ordered ? 'ol' : 'ul'
        return (
          <List key={i} className={`m-0 flex flex-col gap-2 pl-5 ${b.ordered ? 'list-decimal' : 'list-disc'} marker:text-ink-soft`}>
            {b.items.map((item, j) => <li key={j}><Line parts={item} /></li>)}
          </List>
        )
      }
      // the numbers table, scrolls sideways on a narrow phone instead of squashing
      case 'table':
        return (
          <div key={i} className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[420px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr>{b.head.map((c, j) => <th key={j} className="border-b border-white/15 px-2 py-1.5 font-semibold text-ink"><Line parts={c} /></th>)}</tr>
              </thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j}>{r.map((c, k) => <td key={k} className="border-b border-white/[0.06] px-2 py-1.5 align-top"><Line parts={c} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      // a callout line
      case 'quote':
        return <p key={i} className="m-0 border-l-2 border-[var(--accent)] pl-3 text-ink"><Line parts={b.text} /></p>
      case 'rule':
        return <hr key={i} className="my-1 border-white/10" />
      // plain paragraphs
      default:
        return <p key={i} className="m-0"><Line parts={b.text} /></p>
    }
  })
  return <div className="flex flex-col gap-3 text-[14px] leading-relaxed text-[#B9C3D3]">{out}</div>
}

// the sheet that holds one full report, slides up on the phone and sits centered on a laptop
function ReportSheet({ report, onClose }: { report: Report; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  // slides in when it opens
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from(panel.current, { y: 40, opacity: 0, duration: 0.45, ease: EASE })
  })

  // escape closes it, and the page behind stops scrolling while it's open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // drawn straight into the page body so no tile can sit on top of it
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={report.title}>
      {/* dims and blurs the page behind the sheet, the sheet itself stays sharp */}
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-transparent" />
      <div
        ref={panel}
        style={{ '--accent': 'var(--blue-soft)' } as React.CSSProperties}
        className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[6vh] md:max-h-[88vh] md:w-[680px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
      >
        {/* title row stays put while the report scrolls */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-5 pb-3 pt-4">
          <div className="min-w-0">
            <p className="eyebrow m-0">Week of {day(report.weekOf)}</p>
            <h2 className="m-0 mt-1 text-[17px] font-semibold leading-snug">{report.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {/* the report itself, with room for the home bar at the bottom */}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-4 md:pb-6">
          <Body text={report.body} />
        </div>
      </div>
    </div>,
    document.body,
  )
}

// the sunday research report: the newest one up front, a couple of older ones under it, tap to read
export default function ReportTile({ reports }: { reports: Report[] }) {
  const [open, setOpen] = useState<Report | null>(null)
  const [latest, ...older] = reports

  return (
    <Tile tone="blue" cols={2} label="Weekly research" aside={latest ? `Sun · ${day(latest.weekOf)}` : 'every sunday'}>
      {latest ? (
        <div className="relative flex flex-col gap-3">
          {/* the newest report's headline and short version */}
          <div>
            <span className="block text-[17px] font-semibold leading-snug">{latest.title}</span>
            {latest.summary && <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-[#B9C3D3]">{latest.summary}</p>}
          </div>
          <button
            type="button"
            onClick={() => setOpen(latest)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-[12px] bg-[var(--blue-soft)] px-4 text-sm font-semibold text-[#08142B] transition-transform active:scale-[0.97] md:self-start"
          >
            <FileText size={16} aria-hidden="true" /> Read the report
          </button>
          {/* the last couple of weeks, one tap each */}
          {older.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {older.slice(0, 3).map(r => (
                <li key={r.id}>
                  <button type="button" onClick={() => setOpen(r)} className="flex min-h-11 w-full items-center gap-3 text-left text-[13px] text-ink-soft hover:text-ink">
                    <span className="w-12 shrink-0 font-mono text-xs">{day(r.weekOf)}</span>
                    <span className="min-w-0 truncate">{r.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="relative m-0 text-[13px] text-ink-soft">The first report lands Sunday morning: what people are trying with trading models this week, and what they say it's making.</p>
      )}
      {open && <ReportSheet report={open} onClose={() => setOpen(null)} />}
    </Tile>
  )
}

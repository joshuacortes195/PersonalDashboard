// turns the plain markdown the reports are written in into blocks the page can draw, no html ever gets injected

// a piece of a line: plain words, bold words, a bit of code, or a link
export type Inline = { kind: 'text' | 'bold' | 'code'; text: string } | { kind: 'link'; text: string; href: string }

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: Inline[] }
  | { kind: 'para'; text: Inline[] }
  | { kind: 'quote'; text: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] }
  | { kind: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { kind: 'rule' }

// only web links and in-page links are kept clickable, anything else stays plain text
const safeHref = (href: string) => (/^(https?:\/\/|#)/i.test(href) ? href : null)

// splits one line into bold, code and link pieces
export function parseInline(raw: string): Inline[] {
  // very long lines get cut so a hostile report can't freeze the page while it's read
  const line = raw.slice(0, 2000)
  const out: Inline[] = []
  const re = /\*\*(.{1,300}?)\*\*|`([^`\n]{1,300})`|\[([^\]\n]{1,300})\]\(([^)\s]{1,500})\)/g
  let last = 0
  for (const m of line.matchAll(re)) {
    if (m.index > last) out.push({ kind: 'text', text: line.slice(last, m.index) })
    if (m[1] != null) out.push({ kind: 'bold', text: m[1] })
    else if (m[2] != null) out.push({ kind: 'code', text: m[2] })
    else {
      const href = safeHref(m[4])
      out.push(href ? { kind: 'link', text: m[3], href } : { kind: 'text', text: m[3] })
    }
    last = m.index + m[0].length
  }
  if (last < line.length) out.push({ kind: 'text', text: line.slice(last) })
  return out
}

// the cells of one table row, without the outer pipes
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map(c => parseInline(c.trim()))

// walks the text line by line and groups lines into headings, paragraphs, lists, quotes and tables
export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    // blank lines just separate things
    if (!trimmed) { i++; continue }
    // headings, anything past ### is drawn like ###
    const h = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (h) { blocks.push({ kind: 'heading', level: Math.min(h[1].length, 3) as 1 | 2 | 3, text: parseInline(h[2]) }); i++; continue }
    // a divider line
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) { blocks.push({ kind: 'rule' }); i++; continue }
    // a table needs a header row and a --- row under it
    if (trimmed.startsWith('|') && /^\|?\s*:?-{2,}/.test(lines[i + 1]?.trim() ?? '')) {
      const head = cells(trimmed)
      const rows: Inline[][][] = []
      i += 2
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]))
      blocks.push({ kind: 'table', head, rows })
      continue
    }
    // bullet or numbered lists, one item per line
    const bullet = /^([-*]|\d+[.)])\s+/
    if (bullet.test(trimmed)) {
      const ordered = /^\d/.test(trimmed)
      const items: Inline[][] = []
      while (i < lines.length && bullet.test(lines[i].trim())) items.push(parseInline(lines[i++].trim().replace(bullet, '')))
      blocks.push({ kind: 'list', ordered, items })
      continue
    }
    // quoted lines
    if (trimmed.startsWith('>')) {
      const parts: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) parts.push(lines[i++].trim().replace(/^>\s?/, ''))
      blocks.push({ kind: 'quote', text: parseInline(parts.join(' ')) })
      continue
    }
    // everything else joins up into a paragraph until a blank line or a new block starts
    const parts: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|[-*]\s|\d+[.)]\s|>|\|)/.test(lines[i].trim())) parts.push(lines[i++].trim())
    if (!parts.length) parts.push(lines[i++].trim())
    blocks.push({ kind: 'para', text: parseInline(parts.join(' ')) })
  }
  return blocks
}

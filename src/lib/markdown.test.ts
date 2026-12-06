import { describe, expect, it } from 'vitest'
import { parseInline, parseMarkdown } from './markdown'

describe('parseMarkdown', () => {
  // headings, lists, tables and paragraphs each come out as their own block
  it('groups lines into blocks', () => {
    const blocks = parseMarkdown(['## Short version', 'line one', 'line two', '', '- a', '- b', '', '| A | B |', '| --- | --- |', '| 1 | 2 |', '', '> careful', '---'].join('\n'))
    expect(blocks.map(b => b.kind)).toEqual(['heading', 'para', 'list', 'table', 'quote', 'rule'])
    expect(blocks[1]).toEqual({ kind: 'para', text: [{ kind: 'text', text: 'line one line two' }] })
    expect(blocks[3]).toMatchObject({ kind: 'table', rows: [[[{ text: '1' }], [{ text: '2' }]]] })
  })

  // numbered lists are told apart from bullets
  it('spots numbered lists', () => {
    expect(parseMarkdown('1. one\n2. two')[0]).toMatchObject({ kind: 'list', ordered: true, items: [[{ text: 'one' }], [{ text: 'two' }]] })
  })
})

describe('parseInline', () => {
  // bold, code and links get split out of the line
  it('splits bold, code and links', () => {
    expect(parseInline('a **b** `c` [d](https://x.com) e')).toEqual([
      { kind: 'text', text: 'a ' }, { kind: 'bold', text: 'b' }, { kind: 'text', text: ' ' }, { kind: 'code', text: 'c' },
      { kind: 'text', text: ' ' }, { kind: 'link', text: 'd', href: 'https://x.com' }, { kind: 'text', text: ' e' },
    ])
  })

  // a javascript: link never becomes clickable
  it('drops unsafe links to plain text', () => {
    expect(parseInline('[x](javascript:alert(1))')[0]).toMatchObject({ kind: 'text' })
  })
})

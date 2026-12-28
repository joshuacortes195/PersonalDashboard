import { beforeEach, describe, expect, it } from 'vitest'
import { asView, pinnedView, rememberView, startView, togglePin } from './views'

// fake address and storage so the tests run anywhere
const store = new Map<string, string>()
const win = { location: { search: '' } }
beforeEach(() => {
  store.clear()
  win.location.search = ''
  const ls = { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => void store.delete(k), setItem: (k: string, v: string) => void store.set(k, v) }
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true })
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true })
})

describe('startView', () => {
  it('opens on overview the first time', () => {
    expect(startView()).toBe('Overview')
  })
  it('opens on the page i used last', () => {
    rememberView('Markets')
    expect(startView()).toBe('Markets')
  })
  it('lets a link from a push win', () => {
    rememberView('Markets')
    win.location.search = '?view=Jobs'
    expect(startView()).toBe('Jobs')
  })
  it('ignores a saved page that no longer exists', () => {
    store.set('hq-last-view', 'Nope')
    expect(startView()).toBe('Overview')
  })
  it('asView rejects unknown names', () => {
    expect(asView('School')).toBe('School')
    expect(asView('x')).toBeNull()
  })
})

describe('pinned page', () => {
  it('opens on the pinned page even after looking at another', () => {
    togglePin('Jobs')
    rememberView('Markets')
    expect(startView()).toBe('Jobs')
  })
  it('still lets a link from a push win', () => {
    togglePin('Jobs')
    win.location.search = '?view=School'
    expect(startView()).toBe('School')
  })
  it('pinning the same page again unpins it', () => {
    expect(togglePin('Jobs')).toBe('Jobs')
    expect(togglePin('Jobs')).toBeNull()
    expect(pinnedView()).toBeNull()
  })
  it('pinning another page moves the pin', () => {
    togglePin('Jobs')
    expect(togglePin('School')).toBe('School')
  })
  it('ignores a saved pin that no longer exists', () => {
    store.set('hq-pinned-view', 'Nope')
    expect(pinnedView()).toBeNull()
  })
})

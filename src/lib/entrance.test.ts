import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { firstVisit, runEntrance, type Stage } from './entrance'

// just enough of a browser for the entrance to run in: events, storage, timers and an address
let store: Map<string, string>
let win: EventTarget & Record<string, unknown>
let doc: EventTarget & Record<string, unknown>
let less = false

// counts listeners so a test can see that none are left behind
let listening = 0

// an event target that keeps the count
function counted(extra: Record<string, unknown>) {
  const t = new EventTarget()
  const add = t.addEventListener.bind(t)
  const remove = t.removeEventListener.bind(t)
  t.addEventListener = (...a: Parameters<typeof add>) => { listening += 1; add(...a) }
  // node only reads capture from an object here, browsers take the plain true as well
  t.removeEventListener = (type, fn, o) => { listening -= 1; remove(type, fn, o === true ? { capture: true } : o) }
  return Object.assign(t, extra) as EventTarget & Record<string, unknown>
}

// a stand in for something on the page
class FakeElement {
  parentElement: FakeElement | null = null
  children: FakeElement[] = []
  style: Record<string, string> = {}
  attrs: Record<string, string> = {}
  opacity = '1'
  button = false
  click = vi.fn()
  cancel = vi.fn()
  animate() { return { cancel: this.cancel } }
  setAttribute(k: string, v: string) { this.attrs[k] = v }
  append(el: FakeElement) { this.children.push(el); el.parentElement = this }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(c => c !== this) }
  closest() { return this.button ? this : null }
  contains(el: unknown) { return el === this }
}
const el = () => new FakeElement() as unknown as HTMLElement & FakeElement

// an event with a few extra fields on it, sent at a fake element
function send(type: string, target?: unknown, extra: object = {}) {
  const e = Object.assign(new Event(type, { cancelable: true }), extra)
  if (target) Object.defineProperty(e, 'target', { value: target })
  win.dispatchEvent(e)
  return e
}

beforeEach(() => {
  vi.useFakeTimers()
  store = new Map()
  less = false
  listening = 0
  win = counted({
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    location: { pathname: '/', search: '', hash: '' },
    matchMedia: () => ({ matches: less }),
    setTimeout: (...a: Parameters<typeof setTimeout>) => setTimeout(...a),
    clearTimeout: (id: number) => clearTimeout(id),
    requestAnimationFrame: (fn: (t: number) => void) => setTimeout(() => fn(performance.now()), 16),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  })
  doc = counted({ visibilityState: 'visible', elementFromPoint: () => null })
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('getComputedStyle', (x: FakeElement) => ({ opacity: x.opacity }))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('firstVisit', () => {
  it('is true once per session', () => {
    expect(firstVisit('k')).toBe(true)
    expect(firstVisit('k')).toBe(false)
  })

  // a push that opens a page, an email sign in link, and an error coming back from one
  it.each([{ search: '?view=School' }, { search: '?code=abc' }, { hash: '#access_token=x' }, { pathname: '/x' }])('skips a link with a job to do: %o', part => {
    Object.assign(win.location as object, part)
    expect(firstVisit('k')).toBe(false)
    // and a plain refresh after it doesn't play it late
    Object.assign(win.location as object, { pathname: '/', search: '', hash: '' })
    expect(firstVisit('k')).toBe(false)
  })

  it('skips for less motion, a hidden tab and blocked storage', () => {
    less = true
    expect(firstVisit('a')).toBe(false)
    less = false
    doc.visibilityState = 'hidden'
    expect(firstVisit('b')).toBe(false)
    doc.visibilityState = 'visible'
    win.sessionStorage = { getItem() { throw new Error('blocked') } }
    expect(firstVisit('c')).toBe(false)
  })
})

describe('runEntrance', () => {
  // plays one animation, adds one decoration, and says when it's over
  const start = () => {
    const page = el()
    const done = vi.fn()
    const stop = runEntrance((stage: Stage) => {
      stage.play(page, [], {})
      stage.add(page, el())
      stage.onEnd(done)
    }, 1000)
    return { page, done, stop }
  }
  // nothing animating, nothing added, no listeners and no timers
  const clean = ({ page, done }: ReturnType<typeof start>) => {
    expect(page.cancel).toHaveBeenCalledTimes(1)
    expect(page.children).toHaveLength(0)
    expect(done).toHaveBeenCalledTimes(1)
    expect(listening).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  }

  it('hides what it adds from screen readers and from taps', () => {
    const { page } = start()
    expect(page.children[0].attrs['aria-hidden']).toBe('true')
    expect(page.children[0].style.pointerEvents).toBe('none')
  })

  it('cleans up at the time limit', () => {
    const run = start()
    vi.advanceTimersByTime(1000)
    clean(run)
  })

  it.each(['keydown', 'wheel', 'touchmove', 'scroll', 'focusin', 'pointerdown'])('ends at once on %s, once', type => {
    const run = start()
    send(type)
    run.stop()
    clean(run)
  })

  it('ends when the page goes to the background', () => {
    const run = start()
    doc.visibilityState = 'hidden'
    doc.dispatchEvent(new Event('visibilitychange'))
    clean(run)
  })

  it('leaves the plain page when it breaks', () => {
    const page = el()
    runEntrance(stage => {
      stage.play(page, [], {})
      throw new Error('broken')
    }, 1000)
    expect(page.cancel).toHaveBeenCalled()
    expect(listening).toBe(0)
  })

  it('stops the click on something that was still hidden', () => {
    start()
    const tab = el()
    tab.button = true
    tab.opacity = '0.2'
    send('pointerdown', tab, { clientX: 5, clientY: 5 })
    expect(send('click', tab).defaultPrevented).toBe(true)
    // the next tap is a normal one
    send('pointerup', tab, { clientX: 5, clientY: 5 })
    vi.advanceTimersByTime(100)
    expect(send('click', tab).defaultPrevented).toBe(false)
  })

  it('passes a tap on to a button that moved out from under the finger', () => {
    start()
    const tile = el()
    tile.button = true
    send('pointerdown', tile, { clientX: 5, clientY: 5 })
    send('pointerup', null, { clientX: 6, clientY: 5 })
    expect(tile.click).toHaveBeenCalledTimes(1)
  })

  it('a drag is not a tap', () => {
    start()
    const tile = el()
    tile.button = true
    send('pointerdown', tile, { clientX: 5, clientY: 5 })
    send('pointerup', null, { clientX: 5, clientY: 90 })
    expect(tile.click).not.toHaveBeenCalled()
  })
})

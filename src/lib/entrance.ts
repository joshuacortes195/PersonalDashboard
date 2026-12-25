// the plumbing under the entrance: decides if it plays, ends it on any input, and puts everything back after

// what an entrance gets to work with, everything done through it is undone at the end
export type Stage = {
  // animates a real element on the page, the base look is never changed so cancelling lands on the real page
  play: (el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) => void
  // adds a decorative element that is taken out at the end
  add: (parent: Element, el: HTMLElement) => void
  // anything else to undo at the end
  onEnd: (undo: () => void) => void
}

// things a person can tap
const TAPPABLE = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="tab"]'

// true when this page load should get the entrance. once per browser session, only on the plain home address
export function firstVisit(key: string): boolean {
  try {
    const seen = window.sessionStorage.getItem(key) !== null
    window.sessionStorage.setItem(key, '1')
    if (seen) return false
  } catch {
    // no storage means we can't remember, so a refresh would replay it. better to never play
    return false
  }
  const { pathname, search, hash } = window.location
  if (pathname !== '/' || search || hash) return false
  if (document.visibilityState === 'hidden') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  // no web animations, no entrance
  return typeof Element.prototype.animate === 'function'
}

// how see-through something is right now, counting everything it sits in
function shownAmount(el: Element | null): number {
  let amount = 1
  for (let at = el; at; at = at.parentElement) amount *= Number(getComputedStyle(at).opacity || 1)
  return amount
}

// a tap that ends the entrance still counts, but never for something that wasn't visible yet
function keepTap(down: PointerEvent) {
  const hit = down.target instanceof Element ? down.target : null
  const button = hit?.closest<HTMLElement>(TAPPABLE) ?? null
  if (!button) return
  const unseen = shownAmount(button) < 0.6

  // stops the click on something that was still hidden
  const onClick = (e: MouseEvent) => {
    if (!unseen) return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  // the button jumped to its real place under the finger, so the tap is passed on by hand
  const onUp = (up: PointerEvent) => {
    const under = document.elementFromPoint?.(up.clientX, up.clientY) ?? null
    const still = Math.hypot(up.clientX - down.clientX, up.clientY - down.clientY) < 12
    if (!unseen && still && !button.contains(under)) button.click()
    window.setTimeout(clean, 80)
  }
  const clean = () => {
    window.removeEventListener('click', onClick, true)
    window.removeEventListener('pointerup', onUp, true)
    window.removeEventListener('pointercancel', clean, true)
  }
  window.addEventListener('click', onClick, true)
  window.addEventListener('pointerup', onUp, true)
  window.addEventListener('pointercancel', clean, true)
}

// runs an entrance and hands back a stop. it ends by itself at the time limit no matter what
export function runEntrance(build: (stage: Stage) => void, limitMs: number): () => void {
  const undo: (() => void)[] = []
  let over = false

  // puts everything back, safe to call twice
  const end = () => {
    if (over) return
    over = true
    for (const fn of undo.reverse()) {
      try {
        fn()
      } catch {
        // one bad undo doesn't stop the rest
      }
    }
  }

  const stage: Stage = {
    play(el, frames, options) {
      if (!el || over) return
      const anim = el.animate(frames, { fill: 'both', ...options })
      undo.push(() => anim.cancel())
    },
    add(parent, el) {
      if (over) return
      el.setAttribute('aria-hidden', 'true')
      el.style.pointerEvents = 'none'
      parent.append(el)
      undo.push(() => el.remove())
    },
    onEnd: (fn) => void (over ? fn() : undo.push(fn)),
  }

  // any input ends it on the spot, the input itself carries on to the page
  const onDown = (e: PointerEvent) => {
    keepTap(e)
    end()
  }
  const onHide = () => document.visibilityState === 'hidden' && end()
  window.addEventListener('pointerdown', onDown, true)
  document.addEventListener('visibilitychange', onHide)
  undo.push(() => {
    window.removeEventListener('pointerdown', onDown, true)
    document.removeEventListener('visibilitychange', onHide)
  })
  for (const type of ['keydown', 'wheel', 'touchmove', 'scroll', 'focusin', 'resize']) {
    window.addEventListener(type, end, { capture: true, passive: true })
    undo.push(() => window.removeEventListener(type, end, { capture: true }))
  }

  // the hard time limit
  const timer = window.setTimeout(end, limitMs)
  undo.push(() => window.clearTimeout(timer))

  // a machine that can't keep up gets the plain page early. the first moments are still busy loading, so they don't count
  const began = performance.now()
  let last = began
  let drops = 0
  let frame = 0
  const watch = (now: number) => {
    if (now - began > 300 && now - last > 100) drops += 1
    last = now
    if (drops >= 3) end()
    else frame = window.requestAnimationFrame(watch)
  }
  frame = window.requestAnimationFrame(watch)
  undo.push(() => window.cancelAnimationFrame(frame))

  try {
    build(stage)
  } catch {
    // a broken entrance is just no entrance
    end()
  }
  return end
}

// true from opening the app until the first screen has used it, so signing out or moving around never replays anything
let fresh = typeof window !== 'undefined' && firstVisit('hq-booted')
// the first unlock of the session gets the real walk in, the ones after it stay quick
let firstUnlock = fresh

// tells the dashboard if this unlock is the first one, and that it's been used a moment later (react's dev mode mounts twice)
export function takeFirstUnlock() {
  const first = firstUnlock
  window.setTimeout(() => (firstUnlock = false), 100)
  return first
}

export const freshOpen = () => fresh

// called by the screen that played it. a moment later, since react's dev mode mounts everything twice
export function spendFreshOpen() {
  window.setTimeout(() => (fresh = false), 100)
}

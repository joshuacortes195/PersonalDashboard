import { runEntrance, type Stage } from './entrance'

// full is the first open with nothing to unlock, unlock is the first face id of a session, quick is every one after it
export type Arrival = 'full' | 'unlock' | 'quick'

const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'
const GLIDE = 'cubic-bezier(0.5, 0, 0.1, 1)'

// when you start walking in on the full one, everything before it is the building in the dark
const WALK_AT = 780
// the tiles light up a beat later, once the logo has cleared them
const LIGHTS_AFTER = 230
// the big logo stays put until the menu under it is fully there
const AFTER = 280

const all = (root: ParentNode, what: string) => [...root.querySelectorAll<HTMLElement>(what)]

// the dark floor fades up room by room, the logo puts itself together, then the lamps come on one at a time
function nightFalls(stage: Stage, root: HTMLElement) {
  stage.play(root.querySelector('[data-plane]'), [{ transform: 'translate(-50%, 6%) rotateX(68deg) scale(0.92)' }, {}], { duration: 1300, easing: OUT })
  all(root, '[data-room]').forEach((el, i) => stage.play(el, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 360, delay: i * 35 }))
  all(root, '[data-lamp]').forEach((el, i) => stage.play(el, [{ opacity: 0 }, {}], { duration: 380, delay: 30 + i * 140, easing: 'ease-out' }))
  all(root, '[data-letter]').forEach((el, i) =>
    stage.play(el, [{ opacity: 0, transform: 'translateY(55%)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 45, easing: OUT }),
  )
  stage.play(root.querySelector('[data-dot]'), [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 380 })
}

// the lock screen on the first open, the face id ring follows the logo. face id itself starts on its own and never waits for this
export function openDoor(root: HTMLElement) {
  return runEntrance(stage => {
    nightFalls(stage, root)
    for (const el of all(root, '[data-under], [data-more]')) {
      stage.play(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 480, easing: OUT })
    }
  }, 1400)
}

// walking in: the floor tilts up to face you and passes by while the logo flies to its place in the menu
export function walkIn(root: HTMLElement, how: Arrival, onLights: () => void, onDone: () => void) {
  const full = how === 'full'
  // the slow walk, where you see the building go by
  const slow = how !== 'quick'
  const from = full ? WALK_AT : 0
  // after face id you're already looking at the building, so the walk itself gets the time
  const takes = full ? 520 : slow ? 900 : 360

  return runEntrance(stage => {
    // whatever ends it, the page is lit and this layer goes away
    stage.onEnd(onDone)
    stage.onEnd(onLights)
    if (full) {
      nightFalls(stage, root)
      // the menu waits in the dark too, and only shows once the logo has landed on it
      for (const el of all(document, '[data-shell]')) stage.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: from + takes - 60 })
    }

    // the tiles wait in the dark until you're on your way in
    if (slow) {
      const lights = window.setTimeout(onLights, from + (full ? LIGHTS_AFTER : takes * 0.45))
      stage.onEnd(() => window.clearTimeout(lights))
    }

    // the logo in the menu that's showing at this size
    const logo = root.querySelector<HTMLElement>('[data-logo] [role="img"]')
    const home = all(document, '[data-home]').find(el => el.offsetWidth > 0)
    if (logo && home) {
      const a = logo.getBoundingClientRect()
      const b = home.getBoundingClientRect()
      const x = b.left + b.width / 2 - (a.left + a.width / 2)
      const y = b.top + b.height / 2 - (a.top + a.height / 2)
      stage.play(logo, [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${b.width / a.width})` }], { duration: takes, delay: from, easing: GLIDE })
      // the real one shows the moment the big one lands on it
      stage.play(home, [{ opacity: 0 }, { opacity: 0 }], { duration: from + takes + AFTER })
    }
    // the lamps turn up as you get closer, so the rooms are at their brightest when the tiles take over
    if (slow) for (const el of all(root, '[data-lamp]')) stage.play(el, [{}, { opacity: 0.95 }], { duration: takes * 0.7, delay: from })
    for (const el of all(root, '[data-under], .halo')) stage.play(el, [{}, { opacity: 0 }], { duration: 140, delay: from })
    stage.play(root.querySelector('[data-plane]'), [{}, { transform: 'translate(-50%, -30%) rotateX(8deg) scale(1.5)' }], { duration: takes, delay: from, easing: GLIDE })
    stage.play(root.querySelector('[data-floor]'), [{ opacity: 1 }, { opacity: slow ? 0.9 : 0.4, offset: 0.45 }, { opacity: 0 }], { duration: slow ? takes + 100 : takes, delay: from })
  }, from + takes + (slow ? AFTER : 0) + 10)
}

// the lights come on room by room: every tile on screen starts further back, comes up to its real spot, and its own color washes over it
export function lightRooms(grid: HTMLElement, how: Arrival) {
  const [takes, spread, back] = how !== 'quick' ? [620, 360, 0.24] : [270, 110, 0.1]

  return runEntrance(stage => {
    const midX = window.innerWidth / 2
    const midY = window.innerHeight / 2
    // where everything is, read in one go before anything moves
    const rooms = all(grid, '[data-tile]')
      .map(el => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.top < window.innerHeight && box.bottom > 0)
    for (const el of all(grid, '[data-eyebrow]')) stage.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: takes })

    rooms.forEach(({ el, box }, i) => {
      const delay = (spread * i) / rooms.length
      // further back means smaller and closer to the middle of the screen
      const x = (midX - box.left - box.width / 2) * back
      const y = (midY - box.top - box.height / 2) * back
      stage.play(el, [{ transform: `translate(${x}px, ${y}px) scale(${1 - back})` }, { transform: 'none' }], { duration: takes, delay, easing: OUT })
      stage.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: takes * 0.45, delay, easing: 'ease-out' })
      const wash = document.createElement('span')
      wash.className = 'room-wash'
      stage.add(el, wash)
      stage.play(wash, [{ opacity: 0.9 }, { opacity: 0 }], { duration: takes, delay, easing: 'ease-in' })
    })
  }, takes + spread + 10)
}

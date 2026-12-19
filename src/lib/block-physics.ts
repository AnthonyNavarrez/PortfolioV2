/**
 * Physics for the message blocks: gravity, stacking, dragging. No DOM here —
 * message-blocks.ts draws whatever this reports.
 */
import Matter from 'matter-js'

const { Bodies, Body, Composite, Constraint, Engine, Query } = Matter

export const STEP_MS = 1000 / 60
const WALL = 400          // thick, so fast throws can't tunnel through
const WALL_HEIGHT = 20000 // blocks queue up above the screen before falling in
const MAX_SPEED = 40
const STILL_STEPS = 60 // a second without visible movement = at rest

export interface BlockWorld {
  add(size: number, x: number, y: number): Matter.Body
  remove(body: Matter.Body): void
  scale(body: Matter.Body, factor: number): void
  grab(body: Matter.Body, x: number, y: number): void
  moveGrab(x: number, y: number): void
  release(): void
  resize(width: number, floorY: number): void
  /** Advance one fixed step. Returns false once everything has come to rest. */
  step(): boolean
  clear(): void
}

export function createBlockWorld(width: number, floorY: number): BlockWorld {
  const engine = Engine.create({ positionIterations: 10, velocityIterations: 8 })
  const fixed = { isStatic: true, friction: 0.8 }
  const floor = Bodies.rectangle(0, 0, 20000, WALL, fixed)
  const left  = Bodies.rectangle(0, 0, WALL, WALL_HEIGHT, fixed)
  const right = Bodies.rectangle(0, 0, WALL, WALL_HEIGHT, fixed)
  Composite.add(engine.world, [floor, left, right])

  const blocks: Matter.Body[] = []
  const rest = new Map<Matter.Body, { x: number; y: number; a: number }>()
  let W = width, F = floorY, still = 0
  let grabbed: Matter.Constraint | null = null

  const clampX = (x: number, half: number) => Math.max(half, Math.min(W - half, x))

  const placeBounds = () => {
    Body.setPosition(floor, { x: W / 2, y: F + WALL / 2 })
    Body.setPosition(left,  { x: -WALL / 2, y: F - WALL_HEIGHT / 2 + WALL })
    Body.setPosition(right, { x: W + WALL / 2, y: F - WALL_HEIGHT / 2 + WALL })
  }
  placeBounds()

  /** Lift a spot straight up until a square there overlaps no other block. */
  const freeY = (cx: number, y: number, half: number, ignore?: Matter.Body) => {
    const others = blocks.filter(b => b !== ignore)
    let cy = y
    for (let i = 0; i < 100; i++) {
      const hits = Query.region(others, { min: { x: cx - half, y: cy - half }, max: { x: cx + half, y: cy + half } })
      if (!hits.length) break
      cy = Math.min(...hits.map(b => b.bounds.min.y)) - half - 2
    }
    return cy
  }

  const release = () => {
    if (grabbed) Composite.remove(engine.world, grabbed)
    grabbed = null
    still = 0
  }

  return {
    add(size, x, y) {
      const half = size / 2
      const cx = clampX(x, half)
      const cy = freeY(cx, Math.min(y, F - half), half)
      const body = Bodies.rectangle(cx, cy, size, size, {
        restitution: 0.15, friction: 0.5, frictionStatic: 0.8, frictionAir: 0.008,
      })
      // A little spin so they tumble instead of landing flat
      Body.setAngle(body, (Math.random() - 0.5) * 0.5)
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.08)
      blocks.push(body)
      Composite.add(engine.world, body)
      still = 0
      return body
    },
    remove(body) {
      if (grabbed?.bodyB === body) release()
      const i = blocks.indexOf(body)
      if (i >= 0) blocks.splice(i, 1)
      rest.delete(body)
      Composite.remove(engine.world, body)
      still = 0
    },
    scale(body, factor) {
      Body.scale(body, factor, factor)
      still = 0
    },
    grab(body, x, y) {
      release()
      grabbed = Constraint.create({
        pointA: { x, y },
        bodyB: body,
        pointB: { x: x - body.position.x, y: y - body.position.y },
        length: 0.01, stiffness: 0.12, damping: 0.1,
      })
      Composite.add(engine.world, grabbed)
    },
    moveGrab(x, y) {
      if (!grabbed) return
      grabbed.pointA = { x: Math.max(0, Math.min(W, x)), y: Math.min(F, y) }
      still = 0
    },
    release,
    resize(width, floorY) {
      const dy = floorY - F
      W = width; F = floorY
      placeBounds()
      for (const b of blocks) Body.setPosition(b, { x: b.position.x, y: b.position.y + dy })
      // Narrower: re-drop whatever the wall would cut through, rather than
      // squeezing it into its neighbours.
      for (const b of blocks) {
        if (b.bounds.max.x <= W + 1) continue
        const half = (b.bounds.max.x - b.bounds.min.x) / 2
        const cx = clampX(b.position.x, half)
        Body.setPosition(b, { x: cx, y: freeY(cx, b.position.y, half, b) })
        Body.setVelocity(b, { x: 0, y: 0 })
      }
      still = 0
    },
    step() {
      Engine.update(engine, STEP_MS)
      let moved = false
      for (const b of blocks) {
        if (b.speed > MAX_SPEED) {
          const k = MAX_SPEED / b.speed
          Body.setVelocity(b, { x: b.velocity.x * k, y: b.velocity.y * k })
        }
        // Safety net: put anything that escaped back in play
        if (b.position.x < 0 || b.position.x > W || b.position.y > F) {
          const half = (b.bounds.max.x - b.bounds.min.x) / 2
          Body.setPosition(b, { x: clampX(b.position.x, half), y: Math.min(b.position.y, F - half) })
          Body.setVelocity(b, { x: 0, y: 0 })
        }
        // Measured against where it last counted as moving, so solver noise and
        // sub-pixel creep don't keep the animation running.
        const r = rest.get(b)
        if (!r || Math.hypot(b.position.x - r.x, b.position.y - r.y) > 1.5 || Math.abs(b.angle - r.a) > 0.015) {
          rest.set(b, { x: b.position.x, y: b.position.y, a: b.angle })
          moved = true
        }
      }
      still = moved || grabbed ? 0 : still + 1
      return still < STILL_STEPS
    },
    clear() {
      release()
      blocks.length = 0
      rest.clear()
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    },
  }
}

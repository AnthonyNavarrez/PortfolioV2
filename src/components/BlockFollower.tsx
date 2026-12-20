import { useEffect, useRef } from 'react'

/**
 * BlockFollower — a stepped clump of gray blocks hanging from a top bar.
 * - Follows the cursor left/right (pull fades as the cursor moves farther down).
 * - Blocks stretch down toward the cursor as it gets close.
 * - Each block drifts gently on its own; drift is off under prefers-reduced-motion.
 *
 * Fills a positioned parent. Purely decorative: it ignores pointer events and
 * tracks the cursor on window, so it can sit behind real content.
 */

type Block = [dx: number, dy: number, w: number, h: number]

// Layout at size = 1: [x offset from centre, y below bar, width, height], back to front.
const BLOCKS: Block[] = [
  [-231, 0, 151, 130], [-80, 0, 188, 110], [-569, 0, 205, 98], [345, 0, 206, 98],
  [-360, 0, 128, 199], [-7, 53, 252, 197], [108, 0, 252, 199], [-254, 85, 253, 198],
  [-653, 0, 136, 49], [517, 0, 136, 49],
]

const SHADES = [
  '#BDBDBD', '#E2E2E2', '#A8A8A8', '#C9C9C9', '#D6D6D6',
  '#9A9A9A', '#C2C2C2', '#E8E8E8', '#B2B2B2', '#8E8E8E',
]

export type BlockFollowerProps = {
  /** Scale of the clump (0.5 = half the reference size). */
  size?: number
  /** Where the clump rests across the width: 0 left, 0.5 centre, 1 right. */
  restX?: number
  /** How far it slides toward the cursor: 0 stays put, 1 goes all the way. */
  pull?: number
  /** Follow easing per frame, 0.03 (lazy) – 0.4 (snappy). */
  speed?: number
  /** How close (px) the cursor must get before blocks stretch. */
  reach?: number
  /** How far below the bar (px) the cursor still pulls the clump sideways. */
  followRange?: number
  /** Idle drift strength: 0 off, 1 subtle, 3 strong. */
  drift?: number
  /** Height of the top bar in px. Set 0 to hide it. */
  barHeight?: number
  barColor?: string
  background?: string
  shades?: string[]
  className?: string
}

export default function BlockFollower({
  size = 0.5,
  restX = 0.5,
  pull = 1,
  speed = 0.12,
  reach = 420,
  followRange = 700,
  drift = 1,
  barHeight = 80,
  barColor = '#1E1E1E',
  background = '#F8F8F8',
  shades = SHADES,
  className,
}: BlockFollowerProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const blockRefs = useRef<(HTMLDivElement | null)[]>([])
  // Keep latest props readable inside the animation loop without restarting it.
  const opts = useRef({ size, restX, pull, speed, reach, followRange, drift, barHeight })
  useEffect(() => {
    opts.current = { size, restX, pull, speed, reach, followRange, drift, barHeight }
  }, [size, restX, pull, speed, reach, followRange, drift, barHeight])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const n = BLOCKS.length
    // Stable per-block drift rhythm: [x speed, x phase, h speed, h phase, y speed, y phase]
    const rhythm = BLOCKS.map((_, i) => {
      const r = (k: number) => {
        const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453
        return v - Math.floor(v)
      }
      return [0.35 + r(1) * 0.4, r(2) * 6.28, 0.3 + r(3) * 0.4, r(4) * 6.28, 0.25 + r(5) * 0.35, r(6) * 6.28]
    })

    let width = root.clientWidth
    // Keep the whole clump inside the container
    const clampX = (x: number) => {
      const half = Math.min(width / 2, 653 * opts.current.size + 24)
      return Math.max(half, Math.min(width - half, x))
    }
    const restAt = () => clampX(width * opts.current.restX)
    let target = restAt()
    let pointer: { x: number; y: number } | null = null // viewport coords
    let px = 0
    let py: number | null = null
    let infl = 1
    let visible = true
    const xs: number[] = new Array(n).fill(target)
    const ex: number[] = new Array(n).fill(0)
    let raf = 0

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduce = mq.matches

    const stretchFor = (i: number, x: number) => {
      if (py == null) return 0
      const { size: S, reach: R, barHeight: BAR } = opts.current
      const [dx, dy, w, h] = BLOCKS[i]
      const cx = x + (dx + w / 2) * S
      const bottom = BAR + (dy + h) * S
      const gap = py - bottom
      if (gap <= 0) return 0
      const hx = Math.max(Math.abs(px - cx) - (w * S) / 2, 0)
      const d = Math.hypot(hx, gap)
      let p = Math.max(0, 1 - d / R)
      p = p * p * (3 - 2 * p)
      return gap * p * 0.92
    }

    const paint = (now: number, animate: boolean) => {
      const { size: S, speed: sp, drift: dr, barHeight: BAR } = opts.current
      const amt = reduce ? 0 : dr
      const t = now / 1000
      let moving = false
      for (let i = 0; i < n; i++) {
        const [dx, dy, w, h] = BLOCKS[i]
        if (animate) {
          const depth = (dy + h) / 283
          const k = sp * (1.1 - depth * 0.45) * (0.35 + 0.65 * infl)
          xs[i] += (target - xs[i]) * k
          const goal = stretchFor(i, xs[i])
          ex[i] += (goal - ex[i]) * 0.16
          if (Math.abs(target - xs[i]) > 0.2 || Math.abs(goal - ex[i]) > 0.3) moving = true
        } else {
          xs[i] = target
          ex[i] = stretchFor(i, target)
        }
        const r = rhythm[i]
        const a = amt * (S / 0.5)
        const ox = a * 5 * Math.sin(t * r[0] + r[1])
        const oh = a * 7 * Math.sin(t * r[2] + r[3])
        const oy = dy > 0 ? a * 4 * Math.sin(t * r[4] + r[5]) : 0
        const el = blockRefs.current[i]
        if (el) {
          el.style.transform = `translate3d(${xs[i] + dx * S + ox}px, ${BAR - 2 + dy * S + oy}px, 0)`
          el.style.width = `${w * S}px`
          el.style.height = `${Math.max(8, h * S + 2 + ex[i] + oh)}px`
        }
      }
      return moving || amt > 0
    }

    const loop = (now: number) => {
      raf = visible && paint(now, true) ? requestAnimationFrame(loop) : 0
    }
    const kick = () => {
      if (!visible) return
      if (reduce) { paint(performance.now(), false); return }
      if (!raf) raf = requestAnimationFrame(loop)
    }

    // Also runs on scroll: the cursor stays put while the blocks move under it
    const track = () => {
      if (!pointer) return
      const rect = root.getBoundingClientRect()
      px = pointer.x - rect.left
      py = pointer.y - rect.top
      const { pull: PULL, followRange: FR, barHeight: BAR } = opts.current
      const g = Math.max(0, 1 - Math.max(0, py - BAR) / FR)
      infl = g * g * (3 - 2 * g)
      const rest = restAt()
      target = clampX(rest + (px - rest) * infl * PULL)
      kick()
    }
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; track() }
    const onLeave = () => { pointer = null; py = null; target = restAt(); kick() }
    const onResize = () => {
      width = root.clientWidth
      target = restAt()
      kick()
    }
    const onMq = (e: MediaQueryListEvent) => { reduce = e.matches; kick() }

    const page = document.documentElement
    window.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', track, { passive: true })
    page.addEventListener('pointerleave', onLeave)
    const ro = new ResizeObserver(onResize)
    ro.observe(root)
    // Don't animate while scrolled out of view (or display: none)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      kick()
    })
    io.observe(root)
    mq.addEventListener('change', onMq)

    paint(performance.now(), false)
    kick()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', track)
      page.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
      io.disconnect()
      mq.removeEventListener('change', onMq)
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className={className}
      aria-hidden="true"
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background, pointerEvents: 'none' }}
    >
      {BLOCKS.map((_, i) => (
        <div
          key={i}
          ref={(el) => { blockRefs.current[i] = el }}
          style={{ position: 'absolute', top: 0, left: 0, background: shades[i % shades.length], willChange: 'transform, height' }}
        />
      ))}
      {barHeight > 0 && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barHeight, background: barColor }} />
      )}
    </div>
  )
}

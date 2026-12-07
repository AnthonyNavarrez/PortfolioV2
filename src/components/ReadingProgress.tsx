import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import './ReadingProgress.css'

// Case study routes that get the bar (see App.tsx).
const CASE_STUDY_PATHS = ['/homie', '/momento', '/gcal', '/homebody', '/handvfx', '/fitzi', '/acm-design']

/** Thin blue bar fixed to the bottom of the screen showing how far down the
 *  page the reader is. Only rendered on case study pages. */
export default function ReadingProgress() {
  const { pathname } = useLocation()
  const show = CASE_STUDY_PATHS.includes(pathname)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!show) return
    const bar = barRef.current
    if (!bar) return
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      bar.style.transform = `scaleX(${p})`
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update) }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Page height changes as images/videos load — keep the ratio right.
    const ro = new ResizeObserver(schedule)
    ro.observe(document.body)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      ro.disconnect()
    }
  }, [show, pathname])

  if (!show) return null
  return (
    <div className="reading-progress" aria-hidden="true">
      <div ref={barRef} className="reading-progress__bar" />
    </div>
  )
}

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createStickyType } from '../lib/sticky-type'
import type { PuddleGlyphData, StickyTypeFly } from '../lib/sticky-type'
import { createStickyIcon } from '../lib/stickyIcon'
import type { AIconOutlines } from '../lib/stickyIcon'
import glyphData    from '../assets/v4/puddle-glyphs.json'
import aIconOutlines from '../assets/v4/a-icon-outlines.json'

import iconLocation from '../assets/v4/icon-location.svg'
import iconClock    from '../assets/v4/icon-clock.svg'
import iconFigma    from '../assets/v4/icon-figma.svg'

import videoHomie     from '../assets/homebody-cs/Homie thumbnail.mp4'
import GCalAnimation  from './GCalAnimation'
import coverMomento      from '../assets/v4/cover-momento.png'
import coverFitzi        from '../assets/v4/cover-fitzi.png'
import coverBChat        from '../assets/v4/cover-bchat.png'
import videoInstaWrapped from '../assets/InstaThumbnail.mp4'
import videoInstaWrappedFull from '../assets/InstaWrapped.mp4'
import videHomebody   from '../assets/homebody-cs/resources.mp4'

import BlockFollower from './BlockFollower'
import WorkFooter from './WorkFooter'
import './WorkPageV4.css'

type ProjectAnimation = React.ComponentType
const PROJECTS: { title: string; titleSuffix: string; desc: string; cover?: string; video?: string; animation?: ProjectAnimation; href?: string; modal?: boolean }[] = [
  { title: 'Homie',                   titleSuffix: '',             desc: 'Mobile app digitizing your household, facilitating roommates lives', video: videoHomie,    href: '/homie'    },
  { title: 'Google Calendar Polling', titleSuffix: '| concept',   desc: 'Turning speculative plans into scheduled events',                    animation: GCalAnimation, href: '/gcal'  },
  { title: 'Fitzi',                   titleSuffix: '| AI Startup', desc: 'AI-powered digital wardrobe, style a personalized avatar',           cover: coverFitzi,   href: '/fitzi'    },
  { title: 'Instagram Wrapped',       titleSuffix: '| Concept',   desc: 'Yearly Instagram wrapped animation',                        video: videoInstaWrapped, modal: true       },
  { title: 'Momento',                 titleSuffix: '',             desc: 'Pin memories on a live interactive map of LA',                       cover: coverMomento, href: '/momento'  },
  { title: 'Homebody',                titleSuffix: '',             desc: 'Survive each night, protect your base, explore the map',             video: videHomebody, href: '/homebody' },
  { title: 'BChat',                   titleSuffix: '',             desc: 'Coming soon',                                                        cover: coverBChat                      },
]

// ── First-visit intro ────────────────────────────────────────
// The first time someone enters the site on the Work page (once per browser
// tab session), only the name shows: it pops in at the centre of the screen,
// then floats up into its normal spot and the rest of the page fades in.
// Landing on any other page first skips it, as does reduced motion.
const INTRO_KEY = 'work-intro-played'
const INTRO_SCALE = 1.25   // name size while centred
const FLOAT_AT    = 1500   // ms: pop-in ends ~1140ms, then a short hold
const FLOAT_MS    = 1000   // ms: centre → normal position (average per letter)
const FLOAT_SPREAD = 0.4   // each letter's duration varies ±20% around FLOAT_MS
const FLOAT_STAGGER = 60   // ms: letters set off within this window (kept small so
                           // they leave together and drift apart, not stutter)
const REVEAL_AT   = 2200   // ms: nav, tagline, cards etc. start appearing

let introPending = (() => {
  try {
    if (sessionStorage.getItem(INTRO_KEY)) return false
    if (window.location.pathname !== '/' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sessionStorage.setItem(INTRO_KEY, '1')
      return false
    }
    return true
  } catch {
    return false
  }
})()

function useClock() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true })
    setTime(fmt())
    const id = setInterval(() => setTime(fmt()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

function useTypewriter(text: string, startDelay = 0, charDelay = 38): [string, boolean] {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!text) return
    setDisplayed('')
    setDone(false)
    let i = 0
    let charTimer: ReturnType<typeof setInterval>
    const startTimer = setTimeout(() => {
      charTimer = setInterval(() => {
        i++
        setDisplayed(text.slice(0, i))
        if (i >= text.length) { clearInterval(charTimer); setDone(true) }
      }, charDelay)
    }, startDelay)
    return () => { clearTimeout(startTimer); clearInterval(charTimer) }
  }, [text, startDelay, charDelay])
  return [displayed, done]
}

export default function WorkPageV4() {
  const time = useClock()
  const aIconSvgRef  = useRef<SVGSVGElement>(null)
  const nthonySvgRef = useRef<SVGSVGElement>(null)
  const [loaded, setLoaded] = useState(false)
  const nameRef = useRef<HTMLDivElement>(null)
  const flyNthonyRef = useRef<((opts: StickyTypeFly) => void) | null>(null)
  const [intro] = useState(introPending)
  const [revealed, setRevealed] = useState(!introPending)
  const introOffset = intro ? REVEAL_AT : 0
  const [modalProject, setModalProject] = useState<string | null>(null)
  const [modalClosing, setModalClosing] = useState(false)
  // Play the exit animation first; the modal unmounts when the backdrop fade-out ends
  const closeModal = useCallback(() => setModalClosing(true), [])
  const openModal = useCallback((title: string) => { setModalClosing(false); setModalProject(title) }, [])
  const onBackdropAnimationEnd = useCallback((e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && e.animationName === 'v4-backdrop-out') {
      setModalProject(null)
      setModalClosing(false)
    }
  }, [])
  useEffect(() => {
    if (!modalProject) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeModal() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalProject, closeModal])

  // Intro: centre the name over the viewport before first paint, then float
  // it back to its place and reveal everything else (hidden via the html
  // class — see "First-visit intro" in WorkPageV4.css).
  useLayoutEffect(() => {
    if (!intro) return
    const el = nameRef.current
    if (!el) return
    const root = document.documentElement
    root.classList.add('work-intro')
    root.style.overflow = 'hidden'
    window.scrollTo(0, 0)

    el.style.transition = 'none'
    el.style.transformOrigin = 'center center'
    el.style.transform = 'none'
    const r = el.getBoundingClientRect()
    // Measure how a 100px translate actually moves (large-monitor zoom scales it)
    el.style.transform = 'translateX(100px)'
    const k = (el.getBoundingClientRect().left - r.left) / 100 || 1
    const dx = (window.innerWidth  / 2 - (r.left + r.width  / 2)) / k
    const dy = (window.innerHeight / 2 - (r.top  + r.height / 2)) / k
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${INTRO_SCALE})`

    // Float home letter by letter: drop the whole-name transform and, in the
    // same frame, give every letter its own start pose (where it sat in the
    // centred, scaled-up name) and its own delay + duration back to rest.
    let flyA: Animation | null = null
    const floatT = setTimeout(() => {
      // Where the name really is right now (centred) vs. its resting place —
      // measured, not assumed, so the hand-off to per-letter motion can't jump.
      const t = el.getBoundingClientRect()
      const V = { x: t.left + t.width / 2, y: t.top + t.height / 2 }
      el.style.transform = 'none'
      const n = el.getBoundingClientRect()
      const C = { x: n.left + n.width / 2, y: n.top + n.height / 2 }
      // Start offset (screen px) for a point p of a letter scaled about p
      const from = (p: { x: number; y: number }) => ({
        dx: V.x - C.x + (INTRO_SCALE - 1) * (p.x - C.x),
        dy: V.y - C.y + (INTRO_SCALE - 1) * (p.y - C.y),
        scale: INTRO_SCALE,
      })
      const delays    = Array.from({ length: 7 }, () => Math.random() * FLOAT_STAGGER)
      const durations = Array.from({ length: 7 }, () => FLOAT_MS * (1 - FLOAT_SPREAD / 2 + Math.random() * FLOAT_SPREAD))

      flyNthonyRef.current?.({ from, delays: delays.slice(1), durations: durations.slice(1) })

      // The A is its own SVG, scaled about its bottom centre (CSS transform-origin)
      const a = aIconSvgRef.current
      if (a) {
        const ar = a.getBoundingClientRect()
        const o = from({ x: ar.left + ar.width / 2, y: ar.bottom })
        flyA = a.animate(
          [{ translate: `${o.dx / k}px ${o.dy / k}px`, scale: String(INTRO_SCALE) }, { translate: '0px 0px', scale: '1' }],
          { duration: durations[0], delay: delays[0], easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'backwards' },
        )
      }
    }, FLOAT_AT)
    const revealT = setTimeout(() => {
      introPending = false
      try { sessionStorage.setItem(INTRO_KEY, '1') } catch { /* private mode */ }
      root.style.overflow = ''
      root.classList.remove('work-intro')
      root.classList.add('work-intro-reveal')
      setRevealed(true)
    }, REVEAL_AT)
    const doneT = setTimeout(() => root.classList.remove('work-intro-reveal'), REVEAL_AT + 900)

    return () => {
      clearTimeout(floatT); clearTimeout(revealT); clearTimeout(doneT)
      flyA?.cancel()
      root.classList.remove('work-intro', 'work-intro-reveal')
      root.style.overflow = ''
      el.style.transition = ''
      el.style.transform = ''
      el.style.transformOrigin = ''
    }
  }, [intro])

  useLayoutEffect(() => {
    const id = setTimeout(() => setLoaded(true), 50)
    return () => clearTimeout(id)
  }, [])

  // Capture first clock value so the typewriter runs once on that snapshot
  const [initialTime, setInitialTime] = useState('')
  useEffect(() => {
    if (!initialTime && time) setInitialTime(time)
  }, [time, initialTime])

  const [taglineTyped, taglineDone] = useTypewriter('A product designer leveraging AI and emerging tech into experiences full of whimsy.', introOffset + 320, 36)
  const [locationTyped]          = useTypewriter('Los Angeles, CA', introOffset + 530, 46)
  const [timeTyped, timeDone]    = useTypewriter(initialTime, introOffset + 740, 46)
  const displayedTime = timeDone ? time : timeTyped

  useEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = '#f8f8f8'
    return () => { document.body.style.background = prev }
  }, [])

  useEffect(() => {
    if (!revealed) return
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.v4-card'))
    if (!cards.length) return
    const mountTime = Date.now()
    let initialIdx = 0
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        const el = entry.target as HTMLElement
        const isInitial = Date.now() - mountTime < 400
        const delay = isInitial ? initialIdx++ * 80 : 0
        setTimeout(() => el.classList.add('v4-card--visible'), delay)
        obs.unobserve(el)
      })
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' })
    cards.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [revealed])

  useEffect(() => {
    const svgIcon = aIconSvgRef.current
    const svgN    = nthonySvgRef.current
    if (!svgIcon || !svgN) return

    // Letter pop-in: A + NTHONY appear one at a time in a random order.
    // Slot 0 is the A icon (its own SVG), slots 1–6 are NTHONY's glyphs.
    const POP_START = 150, POP_STAGGER = 90, POP_DURATION = 450
    const order = Array.from({ length: 7 }, (_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]]
    }
    const delays: number[] = []
    order.forEach((slot, rank) => { delays[slot] = POP_START + rank * POP_STAGGER })

    const cleanupA = createStickyIcon(svgIcon, { outlines: aIconOutlines as AIconOutlines, jiggle: 0.25, stickiness: 0.7, lag: 0.5, height: 100 })
    const cleanupN = createStickyType(svgN, {
      glyphs: glyphData as PuddleGlyphData,
      jiggle: 0.25,
      color: '#1a1a1a',
      maxCapHeight: 59,
      padding: 0,
      text: 'NTHONY',
      popIn: { delays: delays.slice(1), duration: POP_DURATION },
    })

    // The A is a separate SVG, so it pops via the CSS `scale` property (keeps
    // its rotate transform). Same overshoot curve as the NTHONY glyphs.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const popA = reduced ? null : svgIcon.animate(
      [{ scale: '0' }, { scale: '1' }],
      { duration: POP_DURATION, delay: delays[0], easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'backwards' },
    )

    flyNthonyRef.current = cleanupN.fly

    return () => { popA?.cancel(); cleanupA(); cleanupN(); flyNthonyRef.current = null }
  }, [])

  return (
    <div className="v4" style={{ position: 'relative' }}>
      {/* Intro backdrop: white, then the page colour grows out from the centre.
          Removed once the page reveals (it's fully page-coloured by then). */}
      {intro && !revealed && (
        <div className="v4-intro-bg" aria-hidden="true">
          <div className="v4-intro-bg__circle" />
        </div>
      )}
      <div className="v4-blocks">
        <BlockFollower background="transparent" barHeight={0} size={0.42} restX={0.72} pull={0.3} speed={0.07} reach={240} followRange={380} />
      </div>
      {/* Main */}
      <main
        className="v4-main"
        style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.2s ease' }}
      >
        {/* Header */}
        <div className="v4-header">
          <div
            ref={nameRef}
            className="v4-name"
            aria-label="Anthony"
            style={intro ? undefined : {
              transform: loaded ? 'scale(1)' : 'scale(0.75)',
              transition: 'transform 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg
              ref={aIconSvgRef}
              aria-hidden="true"
              viewBox="-8 -5 116 115"
              className="v4-name__svg v4-name__svg--a"
            />
            <svg
              ref={nthonySvgRef}
              aria-hidden="true"
              viewBox="0 0 320 70"
              className="v4-name__svg v4-name__svg--nthony"
            />
          </div>

          <p className="v4-tagline">
            {(() => {
              if (!taglineDone) return taglineTyped
              const word = 'whimsy'
              const idx = taglineTyped.indexOf(word)
              if (idx === -1) return taglineTyped
              return <>
                {taglineTyped.slice(0, idx)}
                {word.split('').map((ch, i) => (
                  <span key={i} className="v4-tagline__letter" style={{ animationDelay: `${i * 60}ms` }}>{ch}</span>
                ))}
                {taglineTyped.slice(idx + word.length)}
              </>
            })()}
          </p>

          <div className="v4-meta" style={{ opacity: revealed ? 1 : 0, transition: 'opacity 0.4s ease' }}>
            <span className="v4-meta__item">
              <img src={iconLocation} alt="" className="v4-meta__icon" />
              {locationTyped}
            </span>
            <span className="v4-meta__item">
              <img src={iconClock} alt="" className="v4-meta__icon" />
              {displayedTime}
            </span>
          </div>
        </div>

        {/* Project grid */}
        <div className="v4-grid">
          {PROJECTS.map(p => {
            const inner = <>
              <div className="v4-card__img-wrap" data-cursor={p.modal ? 'v4-modal-card' : p.href ? 'v4-card' : 'v4-locked-card'}>
                {p.animation
                  ? <p.animation />
                  : p.video
                  ? <video
                      src={p.video}
                      className="v4-card__img"
                      autoPlay
                      muted
                      loop
                      playsInline
                      onLoadedMetadata={e => { e.currentTarget.currentTime = 2 }}
                      onTimeUpdate={e => { const v = e.currentTarget; if (v.currentTime >= 10) v.currentTime = 2 }}
                    />
                  : p.cover
                  ? <img src={p.cover} alt={p.title} className="v4-card__img" />
                  : <div className="v4-card__placeholder" />
                }
              </div>
              <p className="v4-card__title">
                {p.title}
                {p.titleSuffix && <span className="v4-card__title-suffix"> {p.titleSuffix}</span>}
              </p>
              <p className="v4-card__desc">{p.desc}</p>
            </>
            if (p.modal) return <button key={p.title} className="v4-card" onClick={() => openModal(p.title)}>{inner}</button>
            if (p.href)  return <Link    key={p.title} className="v4-card" to={p.href}>{inner}</Link>
            // No case study or modal yet (e.g. coming soon): static, non-clickable card
            return <div key={p.title} className="v4-card v4-card--static">{inner}</div>
          })}
        </div>

        {/* Modal */}
        {modalProject && (
          <div
            className={`v4-modal-backdrop${modalClosing ? ' is-closing' : ''}`}
            onClick={closeModal}
            onAnimationEnd={onBackdropAnimationEnd}
          >
            <div className="v4-modal" onClick={e => e.stopPropagation()}>
              <button className="v4-modal__close" onClick={closeModal} aria-label="Close">✕</button>
              <h2 className="v4-modal__title">{modalProject}</h2>
              {modalProject === 'Instagram Wrapped'
                ? <>
                    <video className="v4-modal__video" src={videoInstaWrappedFull} autoPlay loop muted playsInline controls />
                    <p className="v4-modal__credit">
                      Made with Figma Motion
                      <img src={iconFigma} alt="" aria-hidden="true" />
                    </p>
                  </>
                : <p className="v4-modal__coming-soon">Coming soon</p>}
            </div>
          </div>
        )}
      </main>
      <WorkFooter />
    </div>
  )
}

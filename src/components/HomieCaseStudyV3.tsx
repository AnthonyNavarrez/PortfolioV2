import { useEffect, useRef } from 'react'
import { useSections } from '../contexts/NavSidebarContext'
import BackToTop from './BackToTop'
import Reveal from './Reveal'
import iconEmoji from '../assets/v3/icon-emoji.svg'
import iconClock from '../assets/v3/icon-clock.svg'
import iconUsers from '../assets/v3/icon-users.svg'
import iconSpanner from '../assets/v3/icon-spanner.svg'
import appShowcase from '../assets/v3/homie/app-showcase.png'
import homieOnboarding  from '../assets/Homie-onboarding.mp4'
import homieDashboard   from '../assets/Homie-dashboard.mp4'
import homieShoping     from '../assets/Homie-Shopping.mp4'
import homiePantry      from '../assets/Homie-Pantry.mp4'
import homieChores      from '../assets/Homie-Chores.mp4'
import homieRotation    from '../assets/Homie-chore-rotation.mp4'
import homieCalendar    from '../assets/Homie-Calendar.mp4'
import earlyFlows from '../assets/v3/homie/early-flows.png'
import midFidelityFlows from '../assets/v3/homie/mid-fidelity-flows.png'
import screenExplorations from '../assets/v3/homie/screen-explorations.png'
import logoImessage  from '../assets/v3/homie/logo-imessage.png'
import logoGcal      from '../assets/v3/homie/logo-gcal.png'
import logoSplitwise from '../assets/v3/homie/logo-splitwise.png'
import logoOurHome   from '../assets/v3/homie/logo-cohabitable.png'
import './CaseStudyTokens.css'
import './HomieCaseStudyV3.css'

const FEATURES = [
  { title: 'Onboarding',     video: homieOnboarding, body: 'Create an account. Create/join a household, invite roommates with a code. Customize your account and household.' },
  { title: 'Dashboard',      video: homieDashboard,  body: 'Tap a widget to open a feature: Chores, Events, Shopping, Recent activity.' },
  { title: 'Shopping List',  video: homieShoping,    body: 'Shopping items lists who it\'s for, due date, type, who bought it, and optional note. Sorts by urgency. Record pricing and purchase history.' },
  { title: 'Pantry',         video: homiePantry,     body: 'Items have quantity, expiration date, and a tag. Users can add items manually or scan product barcodes. Sorts by expiration.' },
  { title: 'Chores',         video: homieChores,     body: 'Chores have a name, assignees, due date, and frequency. Can be added to Calendar.' },
  { title: 'Rotations',      video: homieRotation,   body: 'Set a rotation to keep track of recurring chores' },
  { title: 'Calendar',       video: homieCalendar,   body: 'Events have names, date, time, recurrence, and notes. Toggle monthly-weekly view. Owner can edit, everyone only views.' },
]

function HomieCaseStudyV3() {
  const surveyRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = surveyRef.current
    if (!el) return
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { el.classList.add('cs-survey-cards--visible'); obs.disconnect() }
    }, { threshold: 0.2 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useSections([
    { id: 'intro',           label: 'Intro' },
    { id: 'problem',         label: 'Problem' },
    { id: 'solution',        label: 'Solution' },
    { id: 'personas',        label: 'Personas' },
    { id: 'comp-analysis',   label: 'Comp. analysis' },
    { id: 'direction',       label: 'Direction' },
    { id: 'process',         label: 'Process' },
    { id: 'visual-identity', label: 'Visual Identity' },
  ])

  return (
    <div className="cs-page">

      <main className="cs-main">
        <div className="cs-content">

          {/* ── Hero ── */}
          <section id="intro" className="cs-section">
            <Reveal instant>
              <div className="cs-hero-image cs-hero-image--intro">
                <img src={appShowcase} alt="Homie app showcase" className="cs-hero-image__bg" />
                <div className="cs-phone-wrap">
                  <video src={homieOnboarding} autoPlay muted loop playsInline className="cs-phone-video" />
                </div>
              </div>
            </Reveal>

            <Reveal instant><h1 className="cs-title">Facilitating Roommate Coordination</h1></Reveal>

            <Reveal instant>
              <div className="cs-meta">
                <div className="cs-meta__item">
                  <div className="cs-meta__label">
                    <img src={iconEmoji} alt="" />
                    <span>Role</span>
                  </div>
                  <p>Product Designer</p>
                  <p>Developer</p>
                </div>
                <div className="cs-meta__item">
                  <div className="cs-meta__label">
                    <img src={iconClock} alt="" />
                    <span>Timeline</span>
                  </div>
                  <p>March – June 2026</p>
                </div>
                <div className="cs-meta__item">
                  <div className="cs-meta__label">
                    <img src={iconUsers} alt="" />
                    <span>Team</span>
                  </div>
                  <p>2 PM's</p>
                  <p>4 Designers</p>
                  <p>3 Developers</p>
                </div>
                <div className="cs-meta__item">
                  <div className="cs-meta__label">
                    <img src={iconSpanner} alt="" />
                    <span>Tools</span>
                  </div>
                  <p>Figma</p>
                  <p>Claude Code</p>
                </div>
              </div>
            </Reveal>
          </section>

          <hr style={{ border: 'none', borderTop: '1px solid #DDDDDD', margin: '-56px 0' }} />

          {/* ── The Problem ── */}
          <section id="problem" className="cs-section">
            <Reveal><p className="cs-eyebrow">THE PROBLEM</p></Reveal>
            <Reveal delay={0.05}>
            <div className="cs-problem">
              <div className="cs-problem__left">
                <h2 className="cs-h2">Conflict stems from poor communication &amp; confusion</h2>
                <p className="cs-body">As college students, we've heard of and even experienced first-hand, countless roommate struggles. Roommate conflict usually stem from poor communication and confusion. Most students manage their roommate situation through scattered text messages and assumptions leading to tension, forgotten responsibilities, wasted food, and even arguments.</p>
                <p className="cs-body--muted" style={{ marginTop: '24px', marginBottom: '-28px' }}>We surveyed 65+ students</p>
                <div className="cs-survey-cards" ref={surveyRef}>
                  <div className="cs-survey-card cs-survey-card--1">
                    <span className="cs-survey-card__stat">92%</span>
                    <p className="cs-survey-card__label">Had never used an app to manage their living situation</p>
                  </div>
                  <div className="cs-survey-card cs-survey-card--2">
                    <span className="cs-survey-card__stat">72%</span>
                    <p className="cs-survey-card__label">Coordinate with roommates over iMessage or in person</p>
                  </div>
                  <div className="cs-survey-card cs-survey-card--3">
                    <span className="cs-survey-card__stat">Struggles</span>
                    <p className="cs-survey-card__label">Communication, chore accountability, scheduling</p>
                  </div>
                </div>
              </div>
            </div>
            </Reveal>
          </section>

          {/* ── Solution ── */}
          <section id="solution" className="cs-section">
            <Reveal><p className="cs-eyebrow">SOLUTION</p></Reveal>
            <Reveal delay={0.05}><h2 className="cs-h2">One unified home with everything in view.</h2></Reveal>

            <div className="cs-feature-list">
              {FEATURES.map((f, i) => (
                <Reveal key={f.title} delay={i * 0.05}>
                  <div className="cs-feature">
                    <div className="cs-feature__phone">
                      <video src={f.video} autoPlay muted loop playsInline preload="auto" className="cs-feature__video" />
                    </div>
                    <div className="cs-feature__info">
                      <p className="cs-feature__title">{f.title}</p>
                      <p className="cs-body--muted">{f.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* ── Personas ── */}
          <section id="personas" className="cs-section">
            <Reveal><p className="cs-eyebrow">PERSONAS</p></Reveal>
            <Reveal delay={0.05}><h2 className="cs-h2">Two roommates. Shared needs.</h2></Reveal>

            <Reveal delay={0.08}>
            <div className="cs-personas">
              <div className="cs-persona-card">
                <div className="cs-persona-card__header">
                  <div className="cs-persona-avatar cs-persona-avatar--teal">
                    <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="30" cy="22" r="12" fill="white" fillOpacity="0.9"/>
                      <ellipse cx="30" cy="56" rx="22" ry="15" fill="white" fillOpacity="0.9"/>
                    </svg>
                  </div>
                  <p className="cs-persona-card__name">Paola</p>
                </div>
                <p className="cs-body--muted">A social butterfly with friends over most weekends and wants her roommates to feel included. She tries to coordinate over iMessage and hopes people see.</p>
                <div className="cs-persona-section">
                  <div className="cs-persona-section__header">
                    <span className="cs-persona-section__label">Goals</span>
                    <div className="cs-persona-section__line" />
                  </div>
                  <p className="cs-body--muted">Give roommates a heads-up early, know if a plan is a problem before it happens, keep the shared space feeling shared</p>
                </div>
                <div className="cs-persona-section">
                  <div className="cs-persona-section__header">
                    <span className="cs-persona-section__label">Struggles</span>
                    <div className="cs-persona-section__line" />
                  </div>
                  <p className="cs-body--muted">Messages get buried, no clear way to ask "is this okay?", finding out after the fact that someone was annoyed</p>
                </div>
              </div>

              <div className="cs-persona-card">
                <div className="cs-persona-card__header">
                  <div className="cs-persona-avatar cs-persona-avatar--purple">
                    <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="30" cy="22" r="12" fill="white" fillOpacity="0.9"/>
                      <ellipse cx="30" cy="56" rx="22" ry="15" fill="white" fillOpacity="0.9"/>
                    </svg>
                  </div>
                  <p className="cs-persona-card__name">Kathy</p>
                </div>
                <p className="cs-body--muted">Juggling a heavy course load and a part-time job. She doesn't want to police anyone, she just needs to know what's happening at home and when she can count on quiet.</p>
                <div className="cs-persona-section">
                  <div className="cs-persona-section__header">
                    <span className="cs-persona-section__label">Goals</span>
                    <div className="cs-persona-section__line" />
                  </div>
                  <p className="cs-body--muted">Request quiet time for exams and interviews, remember her chore week without thinking about it, use her groceries before they expire</p>
                </div>
                <div className="cs-persona-section">
                  <div className="cs-persona-section__header">
                    <span className="cs-persona-section__label">Struggles</span>
                    <div className="cs-persona-section__line" />
                  </div>
                  <p className="cs-body--muted">Forgetting rotations, food going bad in the back of the fridge, feeling like the nag when she reminds people</p>
                </div>
              </div>
            </div>
            </Reveal>

            <Reveal><h3 id="comp-analysis" className="cs-h3">Competitive analysis</h3></Reveal>
            <Reveal delay={0.05}>
              <div className="cs-table">
                <div className="cs-table__header">
                  <span className="cs-table__col--tool"></span>
                  <span className="cs-table__col--works">WHAT WORKS</span>
                  <span className="cs-table__col--missing">WHAT'S MISSING FOR ROOMMATES</span>
                </div>
                {[
                  { logo: logoImessage,  alt: 'iMessage',        works: 'Everyone already has it, instant', missing: 'Plans and requests get buried, no shared state of the house' },
                  { logo: logoGcal,      alt: 'Google Calendar',  works: 'Familiar, reliable scheduling', missing: 'No house-level view, no way to ask "is this okay?"' },
                  { logo: logoSplitwise, alt: 'Splitwise',        works: 'Strong at splitting bills', missing: 'Bills only, no chores, lists or calendar, free tier now capped' },
                  { logo: logoOurHome,   alt: 'OurHome',          works: 'Chores, shopping list and calendar in one', missing: 'Point-based rewards can feel childish for adults, dated interface' },
                ].map((row) => (
                  <div className="cs-table__row" key={row.alt}>
                    <span className="cs-table__col--tool">
                      <img src={row.logo} alt={row.alt} className="cs-table__tool-logo" data-cursor="app-logo" data-cursor-label={row.alt} />
                    </span>
                    <span className="cs-table__col--works">{row.works}</span>
                    <span className="cs-table__col--missing">{row.missing}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </section>

          {/* ── Product Direction ── */}
          <section id="direction" className="cs-section">
            <Reveal><p className="cs-eyebrow">PRODUCT DIRECTION</p></Reveal>
            <Reveal delay={0.05}><h2 className="cs-h2">Visibility over conversation.</h2></Reveal>
            <Reveal delay={0.08}>
              <p className="cs-body--muted cs-body--lg">Our research kept pointing to the same thing: most roommate conflict is less about the specific chore or the event. It's about not knowing. Someone forgot it was their week, or didn't see the text, or found out after the fact.</p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="cs-body--muted cs-body--lg">So instead of another place to talk, Homie is a place to see. Each part of the app answers a question before anyone has to ask it.</p>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="cs-direction-cards">
                {[
                  { title: 'Whose turn is it?',          body: 'Chore rotations the whole house can see, no one has to be the one who reminds',               bg: '#b18d7a', rotate: '0.5deg'  },
                  { title: 'What do we have?',            body: 'A shared pantry and shopping list, food gets used before it expires and nobody buys extra.',    bg: '#d0bcb2', rotate: '-1deg'  },
                  { title: "What's happening this week?", body: 'One house calendar where hosting plans and quiet hours show up before they become a problem.',   bg: '#d4ae9b', rotate: '1deg'   },
                ].map(c => (
                  <div key={c.title} className="cs-direction-card" style={{ background: c.bg, transform: `rotate(${c.rotate})` }}>
                    <p className="cs-direction-card__title">{c.title}</p>
                    <p className="cs-direction-card__body">{c.body}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </section>

          {/* ── Process ── */}
          <section id="process" className="cs-section">
            <Reveal><p className="cs-eyebrow">PROCESS</p></Reveal>
            <Reveal delay={0.05}><h2 className="cs-h2">From priorities to user flows.</h2></Reveal>
            <Reveal delay={0.08}><p className="cs-body--muted cs-body--lg">Brainstormed from the survey and other research, then created a short PRD for each feature. Every requirement got a priority. Prioritizing forced the decisions that shaped the product.</p></Reveal>

            <Reveal delay={0.1}>
              <div className="cs-priority-circles">
                {[
                  { level: 'P0', desc: 'Must ship for MVP',    size: 174 },
                  { level: 'P1', desc: 'Makes it delightful',  size: 157 },
                  { level: 'P2', desc: 'Nice to have',         size: 141 },
                ].map(p => (
                  <div key={p.level} className="cs-priority-circle" style={{ width: p.size, height: p.size }}>
                    <p className="cs-priority-circle__level" style={{ fontSize: p.size * 0.157 }}>{p.level}</p>
                    <p className="cs-priority-circle__desc"  style={{ fontSize: p.size * 0.088 }}>{p.desc}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal><h3 className="cs-h3">Mapping user flows in low / mid fidelity</h3></Reveal>
            <Reveal delay={0.05}>
              <div className="cs-gallery-card">
                <img src={earlyFlows} alt="Early mobile flows" />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="cs-gallery-card">
                <img src={midFidelityFlows} alt="Mid-fidelity feature flows" />
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="cs-gallery-card">
                <img src={screenExplorations} alt="Additional screen explorations" />
              </div>
            </Reveal>
          </section>

          {/* ── Visual Language ── */}
          <section id="visual-identity" className="cs-section">
            <Reveal><p className="cs-eyebrow">VISUAL LANGUAGE</p></Reveal>
            <Reveal delay={0.05}><h2 className="cs-h2">A friendly space, not another task manager.</h2></Reveal>
            <Reveal delay={0.08}><p className="cs-body--muted cs-body--lg">The visual language was aimed to feel like a friendly, shared space, and less of a soulless productivity tool. Chores and rent are stressful enough already. An early concept for the dashboard was magnets on a fridge, inspired by the place roommates already leave notes for each other, but felt too childish in high fidelity.</p></Reveal>

            <Reveal delay={0.1}>
            <div className="cs-design-system">
              <p className="cs-design-system__label">Homie / Design system</p>
              <p style={{ fontFamily: "'Gowun Batang', serif", fontWeight: 700, fontSize: 32, color: '#2e0800', lineHeight: 1 }}>Header 1 - 32 pt Gowun Batang (Bold)</p>
              <p style={{ fontFamily: "'Gowun Batang', serif", fontWeight: 700, fontSize: 22, color: '#2e0800', lineHeight: 1.3 }}>Header 2 - 22 pt Gowun Batang (Bold)</p>
              <p style={{ fontFamily: "'Gowun Batang', serif", fontWeight: 700, fontSize: 16, color: '#2e0800', lineHeight: 1.2 }}>Body 1 - 16 pt Gowun Batang (Bold)</p>
              <p style={{ fontFamily: "'Albert Sans', sans-serif", fontWeight: 500, fontSize: 14, color: '#2e0800' }}>Body Medium - 14 pt Albert Sans (Medium)</p>
              <p style={{ fontFamily: "'Albert Sans', sans-serif", fontWeight: 400, fontSize: 14, color: '#2e0800' }}>Body Regular - 14 pt Albert Sans (Regular)</p>
              <p style={{ fontFamily: "'Albert Sans', sans-serif", fontWeight: 400, fontSize: 12, color: '#2e0800' }}>Small - 12 pt Albert Sans (Regular)</p>
              <div className="cs-color-palette">
                <div className="cs-color-swatch" style={{ background: '#2e0800' }} />
                <div className="cs-color-swatch" style={{ background: 'rgba(46,8,0,0.67)' }} />
                <div className="cs-color-swatch" style={{ background: '#d0bcb2' }} />
                <div className="cs-color-swatch" style={{ background: '#4d797e' }} />
                <div className="cs-color-swatch" style={{ background: '#fcf5ee' }} />
                <div className="cs-color-swatch cs-color-swatch--wide" style={{ background: 'linear-gradient(151deg, #ffd2cd 1.6%, #fffbe4 56%, #7cebff 100%)' }} />
              </div>
            </div>
            </Reveal>
          </section>

          <BackToTop />
        </div>
      </main>
    </div>
  )
}

export default HomieCaseStudyV3

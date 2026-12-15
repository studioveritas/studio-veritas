'use client'

// /index — the whole site on one long, parallax-scrolling page, laid out as a technical index
// (stripe.dev): numbered §sections, Fig. captions, hairline grids, counts.
//
// Hidden page (see app/index/page.tsx). No copy lives here: work, case studies, services,
// clients and news arrive as props from the shared data files; the home copy, principles,
// team and For companies / For agencies copy are imported from the components that own them.
//
// The site's own chrome does the rest, exactly as on every page: nav bar + Ask Veritas
// (app/layout.tsx), For companies / For agencies buttons, the day/night switch and clock,
// the footer triangle and slide-up footer (SiteShell). The client login uses the real login.

import { useEffect, useMemo, useRef, useState, useActionState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { SiteShell } from './site-shell'
import { openContactPanel, CONTACT_PANELS, CONTACT_EMAIL, LINKEDIN_URL } from './site-chrome'
import { HOME_COPY } from './experience'
import { STEPS } from './process'
import { TEAM } from './team'
import { PROCESS_ICON_SRC, ICON_SRC_BLACK } from './media'
import { login } from '@/app/clients/actions'
import { Arcade } from './site-index-arcade'
import { OnRotation } from './on-rotation'
import { Merch } from './site-index-merch'
import { MERCH } from './merch-data'
import './site-index.css'

const SECS = [
  ['principles', 'Principles'],
  ['services', 'Services'],
  ['work', 'Work'],
  ['clients', 'Clients'],
  ['team', 'Team'],
  ['news', 'News + Insights'],
  ['client-login', 'Client login'],
  ['contact', 'Contact'],
  ['arcade', 'Arcade'],
]
const pad = (n) => String(n).padStart(2, '0')
const isNight = () => typeof document !== 'undefined' && document.documentElement.classList.contains('sv-night')
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ───────────── typewriter ───────────── */
function Typed({ text, speed = 70, start = true, className = '', as: Tag = 'p' }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) return
    if (reduced()) { setN(text.length); return }
    setN(0)
    let i = 0
    const step = Math.max(1, Math.round(speed / 30))
    const id = setInterval(() => { i = Math.min(text.length, i + step); setN(i); if (i >= text.length) clearInterval(id) }, 33)
    return () => clearInterval(id)
  }, [text, speed, start])
  return (
    <Tag className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      {n < text.length && <span className="svx-caret" aria-hidden="true" />}
    </Tag>
  )
}

/* ───────────── pop-out module (principles, bios) ───────────── */
function Pop({ pop, onClose }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null
  return createPortal(
    <div className={`svx-pop ${pop ? 'on' : ''}`} role="dialog" aria-modal="false" aria-label={pop?.title || ''} data-sv-modal={pop ? 'open' : undefined}>
      {pop && (
        <div className="svx-mod">
          <button className="svx-x" onClick={onClose} aria-label="Close">×</button>
          <h3>{pop.title}</h3>
          <Typed key={pop.title} text={pop.text} speed={90} className="svx-pop-t" />
          {pop.links?.length ? (
            <div className="svx-pop-ex">
              {pop.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            </div>
          ) : null}
        </div>
      )}
    </div>,
    document.body
  )
}

/* ───────────── Fig. 1: the Veritas eye, in dots ───────────── */
function Eye() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv.getContext('2d')
    let w = 0, h = 0, mx = 0.5, my = 0.5, px = 0, py = 0, blink = 0, last = performance.now(), raf = 0, visible = true
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); w = cv.width = Math.round(r.width * d); h = cv.height = Math.round(r.height * d) }
    const ro = new ResizeObserver(size); ro.observe(cv)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(cv)
    const move = (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height }
    window.addEventListener('pointermove', move, { passive: true })
    const still = reduced()
    const draw = (t) => {
      raf = requestAnimationFrame(draw)
      if (!w || !visible) return
      const ink = isNight() ? '#fff' : '#0b0b0e'
      ctx.clearRect(0, 0, w, h)
      const s = Math.min(w, h * 1.25) * 0.8, cx = w / 2, cy = h * 0.54, step = Math.max(5, Math.round(s / 70))
      const tx = Math.max(-1, Math.min(1, (mx - 0.5) * 2)), ty = Math.max(-1, Math.min(1, (my - 0.5) * 2))
      px += (tx - px) * 0.08; py += (ty - py) * 0.08
      if (!still && t - last > 4200) { blink = 1; last = t }
      blink = Math.max(0, blink - 0.06)
      const open = 1 - Math.sin(blink * Math.PI) * 0.95
      const A = [cx, cy - s * 0.52], B = [cx - s * 0.6, cy + s * 0.42], C = [cx + s * 0.6, cy + s * 0.42]
      const side = (x, y, p, q) => (x - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1])
      const inTri = (x, y) => { const a = side(x, y, B, C), b = side(x, y, C, A), c = side(x, y, A, B); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0) }
      const ecx = cx, ecy = cy + s * 0.06, ew = s * 0.36, eh = s * 0.2 * open, pr = s * 0.11
      const pcx = ecx + px * s * 0.12, pcy = ecy + py * s * 0.05 * open
      ctx.fillStyle = ink
      for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
        if (!inTri(x, y)) continue
        const nx = (x - ecx) / ew, ny = (y - ecy) / Math.max(1, eh), inEye = nx * nx + ny * ny < 1
        const dp = Math.hypot(x - pcx, y - pcy)
        let v
        if (inEye) v = dp < pr * open ? 1 : dp < pr * 1.25 * open ? 0.55 : 0.08 + 0.06 * Math.sin(x * 0.05 + t * 0.002)
        else {
          const edge = Math.min(Math.abs(y - (cy + s * 0.42)), Math.abs(side(x, y, B, A)) / s, Math.abs(side(x, y, C, A)) / s)
          v = edge < step * 1.6 ? 1 : Math.abs(nx * nx + ny * ny - 1) < 0.18 ? 0.85 : 0.16 + 0.1 * Math.sin((x + y) * 0.03 - t * 0.0015)
        }
        const r = step * 0.5 * Math.sqrt(v)
        if (r > 0.4) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
      }
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', move) }
  }, [])
  return <canvas ref={ref} role="img" aria-label="The Veritas eye, drawn in dots, following your cursor" />
}

/* ───────────── client login (the real one) ───────────── */
function Login({ privateCount }) {
  const [state, action, pending] = useActionState(login, null)
  return (
    <div className="svx-body svx-cl">
      <div className="svx-card sv-ink">
        <img src={ICON_SRC_BLACK} alt="" width={70} />
        <h3>Client space</h3>
        <p>Access your documents here.</p>
        <p className="svx-k">{privateCount} client-only case studies live here.</p>
      </div>
      <form action={action} className="svx-mod svx-clf">
        <input type="hidden" name="from" value="/clients" />
        <label htmlFor="svx-clp">Enter the password we shared with you</label>
        <div className="svx-row">
          <input id="svx-clp" name="password" type="password" autoComplete="current-password" required aria-invalid={state?.error ? 'true' : undefined} />
          <button type="submit" className="svx-btn svx-blue" disabled={pending}>{pending ? 'Checking…' : 'Enter'}</button>
        </div>
        <p role="alert" className="svx-msg">{state?.error || ''}</p>
      </form>
    </div>
  )
}

/* ───────────── case study / article overlay ───────────── */
function Sections({ sections, accent, positioning, resultStat }) {
  const out = []
  sections.forEach((s) => {
    const results = /^the results$/i.test(s.heading)
    out.push(
      <div key={s.heading} className={`svx-mod svx-rv ${/^truth$/i.test(s.heading) || /^the truth$/i.test(s.heading) ? 'svx-big' : ''}`}>
        <h3 style={{ color: accent }}>{s.heading}</h3>
        {results && resultStat ? <p className="svx-stat"><b style={{ color: accent }}>{resultStat.value}</b> {resultStat.label}</p> : null}
        {s.body ? <p>{s.body}</p> : null}
        {s.list ? <ul>{s.list.map((l, i) => <li key={i}>{l}</li>)}</ul> : null}
      </div>
    )
    if (/^truth$/i.test(s.heading) && positioning) {
      out.push(<div key="big-idea" className="svx-mod svx-rv svx-big"><h3 style={{ color: accent }}>The Big Idea</h3><p>{positioning}</p></div>)
    }
  })
  return out
}

function Overlay({ open, onClose, onStep, from }) {
  const ms = useRef(null)
  const sc = useRef(null)
  const [ready, setReady] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // zoom in from the clicked tile
  useEffect(() => {
    if (!open || !ms.current) return
    const el = ms.current
    setReady(false)
    if (from && !reduced()) {
      const r = from.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight
      el.style.transition = 'none'
      el.style.clipPath = `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round 12px)`
      void el.offsetWidth
      el.style.transition = ''
    }
    requestAnimationFrame(() => { el.style.clipPath = 'inset(0 0 0 0 round 0px)' })
    const t = setTimeout(() => setReady(true), from && !reduced() ? 420 : 20)
    if (sc.current) sc.current.scrollTop = 0
    return () => clearTimeout(t)
  }, [open?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  // reveal modules as they scroll in
  useEffect(() => {
    if (!open || !sc.current) return
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('v'); io.unobserve(e.target) } }), { root: sc.current, threshold: 0.12 })
    sc.current.querySelectorAll('.svx-rv:not(.v)').forEach((m) => io.observe(m))
    return () => io.disconnect()
  }, [open?.key, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  // keys, swipe, lock scroll
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (open.kind === 'work' && e.key === 'ArrowRight') onStep(1)
      if (open.kind === 'work' && e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey, true); document.body.style.overflow = prev }
  }, [open, onClose, onStep])
  const sx = useRef(null)

  if (!mounted) return null
  const d = open?.data
  return createPortal(
    <div className={`svx-ov ${open ? 'on' : ''} ${ready ? 'ready' : ''} ${open?.kind === 'news' ? 'art' : ''}`} role="dialog" aria-modal="true" aria-label={d ? d.title || d.name : 'Case study'} data-sv-modal={open ? 'open' : undefined}
      onTouchStart={(e) => { sx.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { if (sx.current == null || open?.kind !== 'work') return; const dx = e.changedTouches[0].clientX - sx.current; if (Math.abs(dx) > 80) onStep(dx < 0 ? 1 : -1); sx.current = null }}>
      {open && (
        <>
          <div className="svx-ms" ref={ms}>
            <img key={open.key} src={open.kind === 'work' ? d.masterSrc : d.image} srcSet={open.kind === 'work' ? d.masterSrcSet || undefined : undefined} sizes="100vw" alt="" style={d.masterPosition ? { objectPosition: d.masterPosition } : undefined} />
          </div>
          <div className="svx-sc" ref={sc}>
            <div className="svx-in" key={open.key}>
              {open.kind === 'work' ? (
                <>
                  <div className="svx-tt"><h2>{d.title}</h2><p style={{ color: d.accent }}>{d.sub}</p></div>
                  {d.intro ? <div className="svx-mod svx-rv"><p>{d.intro}</p></div> : null}
                  {(() => {
                    const mods = Sections({ sections: d.sections, accent: d.accent, positioning: d.positioning, resultStat: d.resultStat })
                    const imgs = d.images.map((im) => (
                      <figure key={im.src} className="svx-mod svx-rv svx-fig"><img src={im.src} srcSet={im.srcSet || undefined} sizes="(max-width: 800px) 100vw, 760px" alt={im.alt} loading="lazy" /></figure>
                    ))
                    const out = []
                    mods.forEach((m, i) => { out.push(m); if (i > 0 && imgs.length) out.push(imgs.shift()) })
                    return [...out, ...imgs]
                  })()}
                  <div className="svx-mod svx-rv">
                    <h3 style={{ color: d.accent }}>Next</h3>
                    <p>Want to know what your customers really think? Ready for the unfiltered truth? Get in touch: {CONTACT_EMAIL}</p>
                    <p className="svx-row2"><button className="svx-chip" onClick={() => onStep(1)}>Next case study →</button><a className="svx-chip" href={`/work/${d.slug}`}>Open the full page</a></p>
                  </div>
                </>
              ) : (
                <>
                  <div className="svx-tt"><p className="svx-k">{d.name}</p><h2 className="svx-h2s">{d.title}</h2></div>
                  <Sections sections={d.sections} accent="#5683DD" />
                  <div className="svx-mod svx-rv">
                    <h3 style={{ color: '#5683DD' }}>Talk to us</h3>
                    <p>Want to know what your customers really think? Ready for the unfiltered truth? Get in touch: {CONTACT_EMAIL}</p>
                    <p className="svx-row2"><a className="svx-chip" href={`/news/${d.slug}`}>Open the full article</a></p>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="svx-ctl">
            {open.kind === 'work' && <><button onClick={() => onStep(-1)} aria-label="Previous case study">←</button><button onClick={() => onStep(1)} aria-label="Next case study">→</button></>}
            <span>{open.kind === 'work' ? `${open.index + 1} / ${open.total} · ${d.client}` : d.name}</span>
            <button className="svx-x2" onClick={onClose} aria-label="Close">×</button>
          </div>
        </>
      )}
    </div>,
    document.body
  )
}

/* ───────────── the page ───────────── */
export function SiteIndex({ items, tags, cases, services, clients, news, privateCount, rotation = null, merchPreorders = null }) {
  // §10 On rotation shows only while the player is switched on (components/on-rotation-data.js)
  // §11 Merch (index only) shows while switched on in components/merch-data.js
  const secs = [...SECS, ...(rotation ? [['on-rotation', 'On rotation']] : []), ...(MERCH.enabled ? [['merch', 'Merch']] : [])]
  const noOf = (id) => secs.findIndex(([s]) => s === id) + 1
  const root = useRef(null)
  const [filters, setFilters] = useState(() => new Set())
  const [view, setView] = useState('grid')
  const [openSvc, setOpenSvc] = useState(() => new Set())
  const [pop, setPop] = useState(null)
  const [overlay, setOverlay] = useState(null)
  const [active, setActive] = useState('')
  const [heroGo, setHeroGo] = useState(false)
  const [lowCta, setLowCta] = useState(false)
  const caseBySlug = useMemo(() => Object.fromEntries(cases.map((c) => [c.slug, c])), [cases])

  const shown = items.filter((w) => !filters.size || w.tags.some((t) => filters.has(t)))
  const svcCount = services.reduce((a, s) => a + s.items.length, 0)
  const counts = { principles: STEPS.length, services: svcCount, work: items.length, clients: clients.length, team: TEAM.length, news: news.length, 'client-login': 1, contact: 1, arcade: 3, 'on-rotation': rotation?.tracks?.length || 0, merch: MERCH.items.length }
  const heroText = HOME_COPY.join('\n\n')

  /* overlay routing: #work-<slug>, #news-<slug> */
  const openCase = useCallback((slug, from) => {
    const i = cases.findIndex((c) => c.slug === slug)
    if (i < 0) return
    setPop(null)
    setOverlay({ kind: 'work', key: 'w-' + slug, data: cases[i], index: i, total: cases.length, from })
    if (window.location.hash !== '#work-' + slug) history.replaceState(null, '', '#work-' + slug)
  }, [cases])
  const openNews = useCallback((slug, from) => {
    const n = news.find((x) => x.slug === slug && !x.comingSoon)
    if (!n) return
    setPop(null)
    setOverlay({ kind: 'news', key: 'n-' + slug, data: n, from })
    history.replaceState(null, '', '#news-' + slug)
  }, [news])
  const step = useCallback((d) => {
    setOverlay((o) => {
      if (!o || o.kind !== 'work') return o
      const i = (o.index + d + cases.length) % cases.length
      history.replaceState(null, '', '#work-' + cases[i].slug)
      return { ...o, key: 'w-' + cases[i].slug, data: cases[i], index: i, from: null }
    })
  }, [cases])
  const closeOverlay = useCallback(() => {
    setOverlay((o) => { history.replaceState(null, '', window.location.pathname + (o?.kind === 'news' ? '#news' : '#work')); return null })
  }, [])
  useEffect(() => {
    const route = () => {
      const h = window.location.hash.slice(1)
      if (h.startsWith('work-')) openCase(h.slice(5))
      else if (h.startsWith('news-')) openNews(h.slice(5))
    }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [openCase, openNews])

  /* hero types in */
  useEffect(() => { const t = setTimeout(() => setHeroGo(true), reduced() ? 0 : 600); return () => clearTimeout(t) }, [])

  /* parallax + scroll spy + progress */
  useEffect(() => {
    const el = root.current
    let raf = 0
    const run = () => {
      raf = 0
      const y = window.scrollY, vh = window.innerHeight
      const prog = el.querySelector('.svx-prog')
      if (prog) prog.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh))})`
      setLowCta(y > vh * 0.6)
      if (!reduced() && window.innerWidth > 700) {
        el.querySelectorAll('[data-speed]').forEach((n) => {
          const r = n.getBoundingClientRect()
          const d = (r.top + r.height / 2 - vh / 2) * +n.dataset.speed
          n.style.transform = (n.dataset.center ? 'translate(-50%,-50%) ' : '') + `translate3d(0,${d.toFixed(1)}px,0)`
        })
      }
      // Work grid: each column drifts as one block (same offset for every tile in it), so tiles
      // never slide into each other. Only on the 3-column desktop grid.
      el.querySelectorAll('.svx-wg').forEach((g) => {
        const cols = getComputedStyle(g).gridTemplateColumns.split(' ').length
        const r = g.getBoundingClientRect()
        const d = r.top + r.height / 2 - vh / 2
        const on = cols === 3 && !reduced() && window.innerWidth > 900
        g.querySelectorAll('.svx-tile').forEach((t, i) => {
          const sp = on ? [0, -0.05, 0.025][i % 3] : 0
          t.style.transform = sp ? `translate3d(0,${(d * sp).toFixed(1)}px,0)` : ''
        })
      })
      let a = ''
      el.querySelectorAll('[data-sec]').forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.4) a = s.id })
      setActive(a)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [view, filters])

  /* close the pop-out on outside click */
  useEffect(() => {
    if (!pop) return
    const on = (e) => { if (!e.target.closest('.svx-pop, [data-pop-src]')) setPop(null) }
    const key = (e) => e.key === 'Escape' && setPop(null)
    document.addEventListener('click', on)
    window.addEventListener('keydown', key)
    return () => { document.removeEventListener('click', on); window.removeEventListener('keydown', key) }
  }, [pop])

  const principle = (i) => setPop({ title: STEPS[i].label, text: STEPS[i].body, i })
  const bio = (m) => setPop({ title: m.name, text: m.bio, links: [{ href: m.linkedin, label: 'LinkedIn ↗' }, { href: `mailto:${m.contactEmail}`, label: m.contactEmail }] })
  const toggleTag = (t) => setFilters((f) => { const n = new Set(f); n.has(t) ? n.delete(t) : n.add(t); return n })
  const seeAll = (tag) => { setFilters(new Set([tag])); document.getElementById('work')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }) }
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setPop({ title: 'Copied', text: t }) } catch { setPop({ title: 'Email', text: t }) } }
  const imgOf = (e) => e.currentTarget.querySelector('img') || e.currentTarget

  return (
    <SiteShell pageKey="index">
      <div className={`svx ${lowCta ? 'low' : ''}`} ref={root}>
        <div className="svx-prog" aria-hidden="true" />

        <nav className="svx-rail" aria-label="Sections">
          {secs.map(([id, l], i) => (
            <a key={id} href={`#${id}`} className={active === id ? 'on' : ''}><span>{l}</span><b>{pad(i + 1)}</b></a>
          ))}
        </nav>

        {/* ───── HERO ───── */}
        <section className="svx-hero" aria-label="Introduction">
          <div className="svx-hc" data-speed="-.18">
            <div className="svx-hc-a">{heroGo ? <Typed text={heroText} speed={45} as="div" /> : <div aria-hidden="true">&nbsp;</div>}</div>
            <p className="svx-hc-b" aria-hidden="true">Truth brought to life</p>
          </div>
          <div className="svx-cue">SCROLL THE INDEX</div>
          <p className="svx-fig0">Fig. 0 — Sky over Amsterdam, drifting.</p>
        </section>

        {/* ───── INDEX ───── */}
        <section className="svx-sheet svx-ix" id="index" aria-label="Index">
          <div className="svx-eye"><Eye /><p className="svx-fig">Fig. 1 — The Veritas eye. It watches back.</p></div>
          <div className="svx-ixh">
            <span className="svx-k">studio-veritas.com / index</span>
            <h1>Everything we do, on one page.</h1>
            <p>Insight, strategy, platform, ideas and concepts. A small team of big agency talent, laid out as an index. Scroll it, or jump.</p>
            <ol className="svx-toc">
              {secs.map(([id, l], i) => (
                <li key={id}><a href={`#${id}`}><em>§{pad(i + 1)}</em><b>{l}</b><em>({counts[id]})</em></a></li>
              ))}
            </ol>
          </div>
          <div className="svx-stats">
            {[['20+', 'Years of agency craft'], [clients.length, 'Client brands'], [cases.length + privateCount, 'Case studies'], [STEPS.length, 'Principles'], [1, 'Idea. Everywhere.']].map(([n, l]) => (
              <div key={l}><b>{n}</b><span>{l}</span></div>
            ))}
          </div>
        </section>

        <Gap word="TRUTHFUL" speed=".35" />

        {/* ───── §01 PRINCIPLES ───── */}
        <Sheet id="principles" no={1} title="Principles" sub="Three tests every piece of work has to pass. Tap the eye.">
          <div className="svx-pr">
            <div>
              <div className="svx-tri" data-speed="-.05">
                <img className="svx-inv" src={PROCESS_ICON_SRC} alt="The Veritas eye-triangle" />
                {STEPS.map((s, i) => (
                  <button key={s.id} data-pop-src="" className={pop?.i === i ? 'on' : ''} style={[{ left: '50%', top: '24%' }, { left: '17%', top: '90%' }, { left: '83%', top: '90%' }][i]} onClick={() => principle(i)}>{s.label}</button>
                ))}
              </div>
              <p className="svx-fig">Fig. 2 — {STEPS.map((s) => s.label).join(', ')}.</p>
            </div>
            <ul className="svx-plist">
              {STEPS.map((s, i) => (
                <li key={s.id}><button data-pop-src="" onClick={() => principle(i)}><b>{s.label}</b><span>{s.body}</span></button></li>
              ))}
            </ul>
          </div>
        </Sheet>

        <Gap word="NOTICEABLE" speed="-.3" />

        {/* ───── §02 SERVICES ───── */}
        <Sheet id="services" no={2} title="Services" sub="From insight to concept. Artwork and production go to specialists.">
          {services.map((s, i) => {
            const open = openSvc.has(s.id)
            return (
              <div key={s.id} id={s.anchor} className={`svx-sv ${open ? 'open' : ''}`}>
                <button aria-expanded={open} onClick={() => setOpenSvc((o) => { const n = new Set(o); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n })}>
                  <span className="svx-k">({i + 1})</span>
                  <span><h3>{s.title}</h3><span className="svx-d">{s.desc}</span></span>
                  <span className="svx-pl" aria-hidden="true">+</span>
                </button>
                <div className="svx-x"><div>
                  <div className="svx-mod">
                    <dl>{s.items.map(([n, b]) => <div key={n}><dt>{n}</dt><dd>{b}</dd></div>)}</dl>
                    {s.related.length ? (
                      <div className="svx-mini">
                        {s.related.map((w) => (
                          <button key={w.slug} onClick={(e) => openCase(w.slug, imgOf(e))}><img src={w.src} srcSet={w.srcSet || undefined} sizes="180px" alt="" loading="lazy" />{w.name} →</button>
                        ))}
                      </div>
                    ) : null}
                    <p className="svx-row2"><button className="svx-more" onClick={() => seeAll(s.tag)}>See all {s.tag} work</button><button className="svx-more" onClick={() => openContactPanel('companies', s.id)}>Talk to us about {s.title.toLowerCase()}</button></p>
                  </div>
                </div></div>
              </div>
            )
          })}
        </Sheet>

        <Gap word="MEMORABLE" speed=".3" />

        {/* ───── §03 WORK ───── */}
        <Sheet id="work" no={3} title="Work" sub="Selected case studies. Problem, truth, response, results.">
          <div className="svx-rule">
            <h3>Featured ({shown.length})</h3>
            <div className="svx-flt">
              {tags.map((t) => (
                <label key={t}><input type="checkbox" checked={filters.has(t)} onChange={() => toggleTag(t)} />{t} ({items.filter((w) => w.tags.includes(t)).length})</label>
              ))}
            </div>
            <div className="svx-vw" role="group" aria-label="View">
              <button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')} aria-pressed={view === 'grid'}>Grid</button>
              <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'}>Index</button>
            </div>
          </div>
          {view === 'grid' ? (
            <div className="svx-wg" key="grid">
              {shown.map((w, i) => {
                const has = !!caseBySlug[w.slug]
                return (
                  <button key={w.slug} className="svx-tile" disabled={!has} aria-disabled={!has} onClick={(e) => openCase(w.slug, imgOf(e))}>
                    <div className="svx-im">
                      {w.src ? <img src={w.src} srcSet={w.srcSet || undefined} sizes="(max-width: 900px) 50vw, 300px" alt={`${w.client}: ${w.subheading}`} loading="lazy" /> : null}
                      {has && <div className="svx-tov"><b>{w.name}</b>{w.subheading}<br />Open case study →</div>}
                    </div>
                    <div className="svx-meta"><b>{w.name}</b><span>{has ? w.tags.join(' · ') : 'Case study coming'}</span></div>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="svx-wl" key="list">
              {shown.map((w, i) => {
                const has = !!caseBySlug[w.slug]
                return (
                  <button key={w.slug} disabled={!has} onClick={() => openCase(w.slug)}>
                    <em>{pad(i + 1)}</em><b>{w.name}</b><span>{w.subheading}</span><em>{w.tags.join(' · ')}</em><span>{has ? '→' : ''}</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="svx-priv"><span>+ {privateCount} client-only case studies, shown in the client space.</span><a href="#client-login" className="svx-more">Client login</a></div>
        </Sheet>

        <Gap word="ONE IDEA" speed="-.3" />

        {/* ───── §04 CLIENTS ───── */}
        <Sheet id="clients" no={4} title="Clients" sub="Brands we and our team have worked with.">
          <div className="svx-rule"><h3>Clients ({clients.length})</h3><span className="svx-k">Hover to pause</span></div>
          <div className="svx-tick" aria-hidden="true"><div>{[...clients, ...clients].map((c, i) => <img key={i} src={c.logo} alt="" />)}</div></div>
          <div className="svx-lgrid">{clients.map((c) => <div key={c.id}><img src={c.logo} alt={c.name} loading="lazy" /><span>{c.name}</span></div>)}</div>
        </Sheet>

        <Gap word="NO LAYERS" speed=".3" />

        {/* ───── §05 TEAM ───── */}
        <Sheet id="team" no={5} title="Team" sub="Senior people only. You get us, not a layer of account handlers.">
          <div className="svx-tm">
            {TEAM.map((m) => (
              <button key={m.id} data-pop-src="" onClick={() => bio(m)}>
                <div className="svx-ph"><img src={m.photo} alt={m.name} loading="lazy" /></div>
                <b>{m.name}</b><span>Read bio →</span>
              </button>
            ))}
          </div>
        </Sheet>

        <Gap word="NO WASTE" speed="-.3" />

        {/* ───── §06 NEWS ───── */}
        <Sheet id="news" no={6} title="News + Insights" sub="In Signo Veritas: signals from culture, and the useful truths inside them.">
          <div className="svx-rule"><h3>In Signo Veritas ({news.length})</h3><a className="svx-more" href="/news">All news</a></div>
          <div className="svx-nl">
            {news.map((n) => (
              <button key={n.slug} disabled={n.comingSoon} className={n.comingSoon ? 'soon' : ''} onClick={(e) => openNews(n.slug, imgOf(e))}>
                {n.tile ? <img src={n.tile} alt="" loading="lazy" /> : <span />}
                <span><em>{n.name}</em><b>{n.title}</b></span>
                <span className="svx-ar">{n.comingSoon ? 'Soon' : '→'}</span>
              </button>
            ))}
          </div>
        </Sheet>

        <Gap word="THE TRUTH" speed=".3" />

        {/* ───── §07 CLIENT LOGIN ───── */}
        <Sheet id="client-login" no={7} title="Client login" sub="The full suite of case studies and your documents, behind one shared password." bare>
          <Login privateCount={privateCount} />
        </Sheet>

        <Gap word="GET IN TOUCH" speed="-.3" />

        {/* ───── §08 CONTACT ───── */}
        <Sheet id="contact" no={8} title="Contact" sub="Want to know what your customers really think? Ready for the unfiltered truth?">
          <div className="svx-ct">
            <h3>Let’s <a className="svx-sw" href="/play" aria-label="work (secret: play Truth Invaders)"><span className="w">work</span><span className="p" aria-hidden="true">PLAY</span></a> together</h3>
            <div className="svx-ctl3">
              <div><b>Email</b><p>{CONTACT_EMAIL}</p><a className="svx-chip" href={`mailto:${CONTACT_EMAIL}`}>Write</a> <button className="svx-chip" data-pop-src="" onClick={() => copy(CONTACT_EMAIL)}>Copy</button></div>
              <div><b>{CONTACT_PANELS.companies.heading}</b><p>{CONTACT_PANELS.companies.body.replace(/\n/g, ' ')}</p><button className="svx-chip" onClick={() => openContactPanel('companies')}>Read more</button></div>
              <div><b>{CONTACT_PANELS.agencies.heading}</b><p>{CONTACT_PANELS.agencies.body.replace(/\n/g, ' ')}</p><button className="svx-chip" onClick={() => openContactPanel('agencies')}>Read more</button></div>
            </div>
            <p className="svx-fig">Fig. 9 — Roll over “work”. Something is hidden there. · <a href={LINKEDIN_URL}>LinkedIn ↗</a></p>
          </div>
        </Sheet>

        <Gap word="PLAY" speed=".3" />

        {/* ───── §09 ARCADE (index only) ───── */}
        <Sheet id="arcade" no={9} title="Arcade" sub="Truth brought to life, in three games. Shoot, jump, drive.">
          <div className="svx-rule"><h3>Arcade (3)</h3><span className="svx-k">Keyboard or touch</span></div>
          <Arcade />
        </Sheet>

        {rotation && (
          <>
            <Gap word="SPIN" speed=".3" />

            {/* ───── §10 ON ROTATION (index only for now) ───── */}
            <Sheet id="on-rotation" no={10} title="On rotation" sub="What the studio has on repeat. Five tracks, made for the studio.">
              <div className="svx-rule"><h3>On rotation ({rotation.tracks.length})</h3><span className="svx-k">Press play. Sound on.</span></div>
              <OnRotation variant="inline" source={rotation.source} tracks={rotation.tracks} playlist={rotation.playlist} />
              <p className="svx-fig">Fig. 11 — A record at 33⅓. Original music, made for the studio: no samples, no royalties.</p>
            </Sheet>
          </>
        )}

        {MERCH.enabled && (
          <>
            <Gap word="WEAR IT" speed="-.3" />

            {/* ───── MERCH (index only: nowhere else on the site) ───── */}
            <Sheet id="merch" no={noOf('merch')} title="Merch" sub="Only here. Not in the menu, not on any other page. Three tees, a long sleeve, a hoodie and stickers.">
              <div className="svx-rule"><h3>Merch ({MERCH.items.length})</h3><span className="svx-k">Roll over for more views. Click for details</span></div>
              <Merch merch={merchPreorders == null ? MERCH : { ...MERCH, preorders: { ...MERCH.preorders, count: merchPreorders } }} />
              <p className="svx-fig">Fig. 12 — The eye, off the screen and on the back. Pre-orders ship spring 2027.</p>
            </Sheet>
          </>
        )}

        <footer className="svx-ft">
          <div><p className="svx-k">studio-veritas.com / index</p><p>Truth brought to life.</p></div>
          <div><h4>Index</h4>{secs.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</div>
          <div><h4>The full site</h4><a href="/">Home</a><a href="/work">Work</a><a href="/services">Services</a><a href="/principles">Principles</a><a href="/team">Team</a><a href="/news">News + Insights</a><a href="/contact">Contact</a></div>
          <div><h4>Elsewhere</h4><a href={LINKEDIN_URL}>LinkedIn ↗</a><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><p className="svx-k">© {new Date().getFullYear()} Studio Veritas</p></div>
        </footer>
      </div>

      <Pop pop={pop} onClose={() => setPop(null)} />
      <Overlay open={overlay} from={overlay?.from} onClose={closeOverlay} onStep={step} />
    </SiteShell>
  )
}

function Sheet({ id, no, title, sub, children, bare = false }) {
  return (
    <section className="svx-sheet" id={id} data-sec="">
      <div className="svx-lab"><div>
        <div className="svx-no">§{pad(no)}</div>
        <h2>{title}</h2>
        <p>{sub}</p>
        <a className="svx-up" href="#index">↑ Index</a>
      </div></div>
      {bare ? children : <div className="svx-body">{children}</div>}
    </section>
  )
}

function Gap({ word, speed }) {
  return <div className="svx-gap" aria-hidden="true"><span data-speed={speed} data-center="1">{word}</span></div>
}

export default SiteIndex

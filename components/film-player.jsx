'use client'

// Films on case study pages (Dec 2026).
//
// <FilmsBlock>  the "The Films" pop-out on the case study: one card per film
//               (poster, number, title, running time). Clicking a card opens…
// <FilmPlayer>  the pop-out player: a black module over the darkened page, in the
//               site's pop-out style (rounded, hairline border, spring entrance),
//               with its own controls, a playlist of the case study's films, captions,
//               "Up next" at the end of each film, and resume where you left off.
//
// Films are listed in components/work-data.js, inside caseStudy (see CASE-STUDIES.md):
//   films: [
//     { title: 'The Climb', src: 'https://…/the-climb.mp4', poster: '/work/canyon/film-1.jpg',
//       duration: '9:42', captions: '/work/canyon/film-1.vtt', description: 'Optional line' },
//   ]
// `src` may be an MP4 (or WebM) file, or an HLS stream (.m3u8, e.g. from Mux, Cloudflare
// Stream or Bunny Stream; hls.js loads only when one is played). `embed` instead of `src`
// takes a Vimeo or YouTube player URL: it plays in the same pop-out with that player's controls.
//
// Keys while the player is open: Space / K play-pause · ← → 5s · J L 10s · ↑ ↓ volume ·
// M mute · F full screen · C captions · Shift+N / Shift+P next / previous film ·
// 0–9 jump to 0–90% · Escape closes.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { SPRING } from './motion'

const MONO = "'IBM Plex Mono', monospace"
const CURSOR = 'url("/sv-cursor.png") 16 1, auto' // the site's eye-triangle cursor
const SV_BLUE = '#5683DD'
const UP_NEXT_S = 8
const POS_KEY = (src) => `sv-film-pos:${src}`
const CC_KEY = 'sv-film-cc'

const pad = (n) => String(n).padStart(2, '0')
export function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0
  s = Math.floor(s)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}

const store = {
  get(k) { try { return window.localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { window.localStorage.setItem(k, v) } catch {} },
  del(k) { try { window.localStorage.removeItem(k) } catch {} },
  sget(k) { try { return window.sessionStorage.getItem(k) } catch { return null } },
  sset(k, v) { try { window.sessionStorage.setItem(k, v) } catch {} },
}

const isHls = (f) => /\.m3u8(\?|$)/i.test(f?.src || '')

/* ------------------------------------------------------------ icons */

const Play = ({ size = 16 }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 16 20" aria-hidden="true"><polygon points="1,1.5 1,18.5 14.5,10" fill="currentColor" /></svg>
)
const Pause = ({ size = 16 }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 16 20" aria-hidden="true"><rect x="2" y="2" width="4" height="16" fill="currentColor" /><rect x="10" y="2" width="4" height="16" fill="currentColor" /></svg>
)
const Close = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" /></svg>
)
const Speaker = ({ muted }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M2 6.5h3l4-3.5v12l-4-3.5H2z" fill="currentColor" stroke="none" />
    {muted ? <path d="M12 6.5l4 5M16 6.5l-4 5" /> : <><path d="M12 6.5c1 .8 1.5 1.6 1.5 2.5s-.5 1.7-1.5 2.5" /><path d="M14 4.5c1.6 1.2 2.5 2.8 2.5 4.5s-.9 3.3-2.5 4.5" /></>}
  </svg>
)
const Full = ({ on }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {on ? <path d="M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5" /> : <path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5" />}
  </svg>
)
const Step = ({ dir }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    {dir === 'next'
      ? <><polygon points="1,1.5 1,12.5 10,7" fill="currentColor" /><rect x="11" y="1.5" width="2" height="11" fill="currentColor" /></>
      : <><polygon points="13,1.5 13,12.5 4,7" fill="currentColor" /><rect x="1" y="1.5" width="2" height="11" fill="currentColor" /></>}
  </svg>
)

/* ------------------------------------------------------------ the films block */

export function FilmsBlock({ films, onPlay, heading = 'The Films' }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  if (!films?.length) return null
  return (
    <section ref={ref} className="sv-cx-pop sv-cx-wide sv-fb" data-in={seen ? '1' : '0'} aria-labelledby="sv-fb-h">
      <div className="sv-fb-head">
        <h2 id="sv-fb-h" className="sv-cx-h">{heading}</h2>
        <span className="sv-fb-count">{films.length} {films.length === 1 ? 'film' : 'films'}</span>
      </div>
      <ul className={`sv-fb-grid n${Math.min(films.length, 3)}`}>
        {films.map((f, i) => (
          <li key={f.src || f.embed || i}>
            <button type="button" className="sv-fb-card" onClick={(e) => onPlay(i, e.currentTarget)} aria-label={`Play film ${i + 1}: ${f.title}${f.duration ? `, ${f.duration}` : ''}`}>
              <span className="sv-fb-poster">
                {f.poster ? <img src={f.poster} alt="" loading="lazy" decoding="async" draggable={false} /> : <span className="sv-fb-noposter" />}
                <span className="sv-fb-play" aria-hidden="true"><Play size={14} /></span>
                {f.duration && <span className="sv-fb-dur">{f.duration}</span>}
              </span>
              <span className="sv-fb-meta">
                <span className="sv-fb-n">{pad(i + 1)}</span>
                <span className="sv-fb-t">{f.title}</span>
              </span>
              {f.description && <span className="sv-fb-d">{f.description}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------ the player */

export function FilmPlayer({ films, index, onIndex, onClose, accent = SV_BLUE, returnFocus }) {
  const film = films[index]
  const total = films.length
  const hasNext = index < total - 1
  const hasPrev = index > 0
  const embed = !!film?.embed
  const reduce = useReducedMotion()

  const dialogRef = useRef(null)
  const stageRef = useRef(null)
  const videoRef = useRef(null)
  const hlsRef = useRef(null)
  const idleT = useRef(0)
  const lastSave = useRef(0)

  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [cc, setCc] = useState(false)
  const [full, setFull] = useState(false)
  const [idle, setIdle] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [ended, setEnded] = useState(false)
  const [countdown, setCountdown] = useState(UP_NEXT_S)
  const [resumed, setResumed] = useState(null)
  const [error, setError] = useState(false)
  const [hover, setHover] = useState(null) // scrubber hover { x, t }
  const [scrubbing, setScrubbing] = useState(false)

  /* ---- open / close: scroll lock, focus in and back out */
  useEffect(() => {
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    html.dataset.svFilm = 'open'
    setCc(store.sget(CC_KEY) === '1')
    const t = setTimeout(() => dialogRef.current?.focus({ preventScroll: true }), 40)
    return () => {
      clearTimeout(t)
      html.style.overflow = prev
      delete html.dataset.svFilm
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
      returnFocus?.focus?.({ preventScroll: true })
    }
  }, [returnFocus])

  /* ---- load the current film (MP4 directly, HLS natively or via hls.js) */
  useEffect(() => {
    setPlaying(false); setStarted(false); setTime(0); setDur(0); setBuffered(0)
    setEnded(false); setCountdown(UP_NEXT_S); setResumed(null); setError(false); setWaiting(false)
    const v = videoRef.current
    if (!v || embed || !film) return
    let cancelled = false
    const start = () => {
      const saved = parseFloat(store.get(POS_KEY(film.src)) || '0')
      const onMeta = () => {
        if (saved > 10 && (!v.duration || saved < v.duration - 15)) { v.currentTime = saved; setResumed(saved) }
        v.play().catch(() => {}) // a click opened the player, so sound is allowed
      }
      v.addEventListener('loadedmetadata', onMeta, { once: true })
    }
    if (isHls(film) && !v.canPlayType('application/vnd.apple.mpegurl')) {
      import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        if (!Hls.isSupported()) { setError(true); return }
        const hls = new Hls({ capLevelToPlayerSize: true })
        hlsRef.current = hls
        hls.on(Hls.Events.ERROR, (_, d) => d.fatal && setError(true))
        start()
        hls.loadSource(film.src)
        hls.attachMedia(v)
      }).catch(() => setError(true))
    } else {
      start()
      v.src = film.src
      v.load()
    }
    return () => {
      cancelled = true
      savePos(v, film) // closing the player or switching film keeps your place
      hlsRef.current?.destroy(); hlsRef.current = null
      if (v) { v.pause(); v.removeAttribute('src'); v.load() }
    }
  }, [film, embed])

  /* ---- captions on/off */
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    // captions sit a few lines up, clear of the control bar
    const lift = (e) => { for (const cue of e.target.activeCues || []) if (cue.line !== -4) { cue.snapToLines = true; cue.line = -4 } }
    const apply = () => {
      for (const tr of v.textTracks) {
        tr.mode = cc ? 'showing' : 'hidden'
        tr.removeEventListener('cuechange', lift)
        tr.addEventListener('cuechange', lift)
      }
    }
    apply()
    v.textTracks.addEventListener?.('addtrack', apply)
    return () => {
      v.textTracks.removeEventListener?.('addtrack', apply)
      for (const tr of v.textTracks) tr.removeEventListener('cuechange', lift)
    }
  }, [cc, film])

  /* ---- full screen state */
  useEffect(() => {
    const on = () => setFull(!!(document.fullscreenElement || document.webkitFullscreenElement))
    document.addEventListener('fullscreenchange', on)
    document.addEventListener('webkitfullscreenchange', on)
    return () => { document.removeEventListener('fullscreenchange', on); document.removeEventListener('webkitfullscreenchange', on) }
  }, [])

  /* ---- controls hide after a moment of stillness while playing */
  const wake = useCallback(() => {
    setIdle(false)
    clearTimeout(idleT.current)
    idleT.current = setTimeout(() => setIdle(true), 2600)
  }, [])
  useEffect(() => () => clearTimeout(idleT.current), [])
  const hideControls = playing && idle && !scrubbing && !ended

  /* ---- "Up next" countdown at the end of a film */
  useEffect(() => {
    if (!ended || !hasNext) return
    if (countdown <= 0) { onIndex(index + 1); return }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [ended, hasNext, countdown, index, onIndex])

  /* ---- actions */
  const toggle = useCallback(() => {
    const v = videoRef.current
    if (!v || embed) return
    if (ended) { v.currentTime = 0; setEnded(false) }
    if (v.paused) v.play().catch(() => {}); else v.pause()
    wake()
  }, [embed, ended, wake])
  const seekBy = useCallback((s) => {
    const v = videoRef.current
    if (!v || embed || !isFinite(v.duration)) return
    v.currentTime = Math.max(0, Math.min(v.duration - 0.1, v.currentTime + s))
    wake()
  }, [embed, wake])
  const seekTo = useCallback((r) => {
    const v = videoRef.current
    if (!v || embed || !isFinite(v.duration)) return
    v.currentTime = Math.max(0, Math.min(v.duration - 0.1, r * v.duration))
    setTime(v.currentTime)
    if (ended) setEnded(false)
  }, [embed, ended])
  const setVol = useCallback((x) => {
    const v = videoRef.current
    if (!v) return
    v.volume = Math.max(0, Math.min(1, x))
    v.muted = v.volume === 0
    wake()
  }, [wake])
  const toggleMute = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    if (!v.muted && v.volume === 0) v.volume = 0.6
    wake()
  }, [wake])
  const toggleCc = useCallback(() => setCc((c) => { store.sset(CC_KEY, c ? '0' : '1'); return !c }), [])
  const toggleFull = useCallback(() => {
    const el = stageRef.current
    const v = videoRef.current
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)
    } else if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {})
    } else if (el?.webkitRequestFullscreen) {
      el.webkitRequestFullscreen()
    } else if (v?.webkitEnterFullscreen) {
      v.webkitEnterFullscreen() // iPhone: the system player takes over
    }
    wake()
  }, [wake])
  const go = useCallback((i) => { if (i >= 0 && i < total && i !== index) onIndex(i) }, [index, total, onIndex])
  const startOver = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    v.currentTime = 0
    store.del(POS_KEY(film.src))
    setResumed(null)
    v.play().catch(() => {})
  }, [film])

  /* ---- keys (the case study's own keys stand aside while data-sv-modal is open) */
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = e.target instanceof HTMLElement ? e.target.tagName : ''
      const onButton = tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')
      const onRange = tag === 'INPUT' && /^Arrow/.test(e.key)
      if (onButton || onRange) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      let handled = true
      if (k === 'Escape') { if (!document.fullscreenElement) onClose() }
      else if (k === 'Tab') { trapFocus(e, dialogRef.current); handled = false }
      else if (embed) handled = false
      else if (k === ' ' || k === 'k') toggle()
      else if (k === 'ArrowLeft') seekBy(-5)
      else if (k === 'ArrowRight') seekBy(5)
      else if (k === 'j') seekBy(-10)
      else if (k === 'l') seekBy(10)
      else if (k === 'ArrowUp') setVol((videoRef.current?.volume ?? 1) + 0.1)
      else if (k === 'ArrowDown') setVol((videoRef.current?.volume ?? 1) - 0.1)
      else if (k === 'm') toggleMute()
      else if (k === 'f') toggleFull()
      else if (k === 'c' && film?.captions) toggleCc()
      else if (k === 'n' && e.shiftKey) go(index + 1)
      else if (k === 'p' && e.shiftKey) go(index - 1)
      else if (/^[0-9]$/.test(k)) seekTo(Number(k) / 10)
      else handled = false
      if (handled) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [embed, film, index, toggle, seekBy, setVol, toggleMute, toggleFull, toggleCc, go, seekTo, onClose])

  /* ---- video events */
  const onTime = (e) => {
    const v = e.currentTarget
    setTime(v.currentTime)
    if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1))
    const now = Date.now()
    if (now - lastSave.current > 4000) { lastSave.current = now; savePos(v, film) }
  }
  const onEnded = () => {
    setPlaying(false)
    setEnded(true)
    setCountdown(UP_NEXT_S)
    store.del(POS_KEY(film.src))
  }

  /* ---- scrubber */
  const trackRef = useRef(null)
  const ratioAt = (clientX) => {
    const r = trackRef.current.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width))
  }
  const onScrubDown = (e) => {
    if (!dur) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setScrubbing(true)
    seekTo(ratioAt(e.clientX))
  }
  const onScrubMove = (e) => {
    if (!dur || !trackRef.current) return
    const r = ratioAt(e.clientX)
    setHover({ x: r, t: r * dur })
    if (scrubbing) seekTo(r)
  }
  const onScrubUp = (e) => { setScrubbing(false); e.currentTarget.releasePointerCapture?.(e.pointerId) }

  if (!film) return null
  const pct = dur ? (time / dur) * 100 : 0
  const bpct = dur ? (buffered / dur) * 100 : 0
  const embedSrc = embed ? film.embed + (film.embed.includes('?') ? '&' : '?') + 'autoplay=1' : null

  return (
    <motion.div
      className="sv-fp"
      role="dialog"
      aria-modal="true"
      aria-label={`Film ${index + 1} of ${total}: ${film.title}`}
      data-sv-modal="open"
      style={{ '--accent': accent }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.3 }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <style>{PLAYER_CSS}</style>
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        className="sv-fp-mod"
        initial={reduce ? false : { opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
        transition={reduce ? { duration: 0 } : SPRING} // the house spring: no overshoot (components/motion.js)
      >
        <header className="sv-fp-top">
          <div className="sv-fp-titles">
            <span className="sv-fp-kicker">Film {pad(index + 1)} / {pad(total)}</span>
            <h2 className="sv-fp-title">{film.title}</h2>
          </div>
          <button type="button" className="sv-fp-x" onClick={onClose} aria-label="Close film">
            <Close />
          </button>
        </header>

        <div
          ref={stageRef}
          className="sv-fp-stage"
          data-hide={hideControls ? '1' : '0'}
          data-full={full ? '1' : '0'}
          onPointerMove={wake}
          onPointerDown={wake}
        >
          {embed ? (
            <iframe
              key={film.embed}
              src={embedSrc}
              title={film.title}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              className="sv-fp-iframe"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                className="sv-fp-video"
                poster={film.poster}
                playsInline
                preload="metadata"
                crossOrigin={film.captions && /^https?:/i.test(film.captions) ? 'anonymous' : undefined}
                onClick={(e) => {
                  // a tap on a touch screen brings the controls back first
                  if (e.nativeEvent.pointerType === 'touch' && hideControls) { wake(); return }
                  toggle()
                }}
                onDoubleClick={toggleFull}
                onPlay={() => { setPlaying(true); setStarted(true); setEnded(false); wake() }}
                onPause={(e) => { setPlaying(false); savePos(e.currentTarget, film) }}
                onSeeked={(e) => savePos(e.currentTarget, film)}
                onWaiting={() => setWaiting(true)}
                onPlaying={() => setWaiting(false)}
                onCanPlay={() => setWaiting(false)}
                onTimeUpdate={onTime}
                onProgress={onTime}
                onDurationChange={(e) => setDur(e.currentTarget.duration)}
                onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
                onVolumeChange={(e) => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted) }}
                onEnded={onEnded}
                onError={() => !hlsRef.current && setError(true)}
              >
                {film.captions && (
                  <track
                    key={film.captions}
                    kind="captions"
                    src={film.captions}
                    srcLang={film.captionsLang || 'en'}
                    label={film.captionsLabel || 'English'}
                  />
                )}
              </video>

              {/* big play before the film starts, and whenever it's paused mid-way */}
              {!playing && !ended && !error && (
                <button type="button" className="sv-fp-big" onClick={toggle} aria-label={started ? 'Play' : `Play ${film.title}`}>
                  <span><Play size={22} /></span>
                </button>
              )}
              {waiting && playing && <span className="sv-fp-spin" aria-hidden="true" />}

              {resumed != null && time < resumed + 6 && (
                <div className="sv-fp-toast" role="status">
                  Resumed at {fmtTime(resumed)}
                  <button type="button" onClick={startOver}>Start over</button>
                </div>
              )}

              {error && (
                <div className="sv-fp-cover" role="alert">
                  <p>This film couldn’t be loaded.</p>
                  <button type="button" className="sv-fp-btn" onClick={onClose}>Close</button>
                </div>
              )}

              {ended && (
                <div className="sv-fp-cover">
                  {hasNext ? (
                    <>
                      <span className="sv-fp-kicker">Up next · {countdown}s</span>
                      <p className="sv-fp-next">{pad(index + 2)} {films[index + 1].title}</p>
                      <div className="sv-fp-row">
                        <button type="button" className="sv-fp-btn sv-fp-btn-on" onClick={() => go(index + 1)} autoFocus>Play now</button>
                        <button type="button" className="sv-fp-btn" onClick={() => { setEnded(false); setCountdown(UP_NEXT_S); toggle() }}>Watch again</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="sv-fp-kicker">{total > 1 ? 'That’s all the films' : 'The end'}</span>
                      <div className="sv-fp-row">
                        <button type="button" className="sv-fp-btn sv-fp-btn-on" onClick={toggle} autoFocus>Watch again</button>
                        <button type="button" className="sv-fp-btn" onClick={onClose}>Back to the case study</button>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="sv-fp-ctrl" onPointerEnter={() => clearTimeout(idleT.current)} onPointerLeave={wake}>
                <div
                  ref={trackRef}
                  className="sv-fp-track"
                  role="slider"
                  tabIndex={0}
                  aria-label="Seek"
                  aria-valuemin={0}
                  aria-valuemax={Math.floor(dur) || 0}
                  aria-valuenow={Math.floor(time)}
                  aria-valuetext={`${fmtTime(time)} of ${fmtTime(dur)}`}
                  data-scrub={scrubbing ? '1' : '0'}
                  onPointerDown={onScrubDown}
                  onPointerMove={onScrubMove}
                  onPointerUp={onScrubUp}
                  onPointerCancel={onScrubUp}
                  onPointerLeave={() => setHover(null)}
                >
                  <span className="sv-fp-rail"><span className="sv-fp-buf" style={{ width: `${bpct}%` }} /><span className="sv-fp-fill" style={{ width: `${pct}%` }} /></span>
                  <span className="sv-fp-knob" style={{ left: `${pct}%` }} />
                  {hover && <span className="sv-fp-tip" style={{ left: `${hover.x * 100}%` }}>{fmtTime(hover.t)}</span>}
                </div>
                <div className="sv-fp-bar">
                  <div className="sv-fp-group">
                    <button type="button" className="sv-fp-ib" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={13} /> : <Play size={13} />}</button>
                    {total > 1 && (
                      <>
                        <button type="button" className="sv-fp-ib" onClick={() => go(index - 1)} disabled={!hasPrev} aria-label="Previous film"><Step dir="prev" /></button>
                        <button type="button" className="sv-fp-ib" onClick={() => go(index + 1)} disabled={!hasNext} aria-label="Next film"><Step dir="next" /></button>
                      </>
                    )}
                    <span className="sv-fp-time"><b>{fmtTime(time)}</b> / {fmtTime(dur)}</span>
                  </div>
                  <div className="sv-fp-group">
                    <span className="sv-fp-vol">
                      <button type="button" className="sv-fp-ib" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}><Speaker muted={muted || volume === 0} /></button>
                      <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume} onChange={(e) => setVol(parseFloat(e.target.value))} aria-label="Volume" style={{ '--v': `${(muted ? 0 : volume) * 100}%` }} />
                    </span>
                    {film.captions && (
                      <button type="button" className="sv-fp-ib sv-fp-cc" data-on={cc ? '1' : '0'} onClick={toggleCc} aria-pressed={cc} aria-label="Captions">CC</button>
                    )}
                    <button type="button" className="sv-fp-ib" onClick={toggleFull} aria-label={full ? 'Exit full screen' : 'Full screen'}><Full on={full} /></button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {total > 1 && (
          <nav className="sv-fp-list" aria-label="Films">
            {films.map((f, i) => (
              <button key={f.src || f.embed || i} type="button" className="sv-fp-item" aria-current={i === index ? 'true' : undefined} onClick={() => go(i)}>
                <span className="sv-fp-item-n">{pad(i + 1)}</span>
                <span className="sv-fp-item-t">{f.title}</span>
                {f.duration && <span className="sv-fp-item-d">{f.duration}</span>}
              </button>
            ))}
          </nav>
        )}
      </motion.div>
    </motion.div>
  )
}

// Remembers where a film was left (from 10s in, until 15s from the end) on this browser.
function savePos(v, film) {
  if (!v || !film?.src || !v.duration || !isFinite(v.duration)) return
  if (v.currentTime > 10 && v.currentTime < v.duration - 15) store.set(POS_KEY(film.src), v.currentTime.toFixed(1))
  else if (v.currentTime >= v.duration - 15) store.del(POS_KEY(film.src))
}

function trapFocus(e, root) {
  if (!root) return
  const els = [...root.querySelectorAll('button:not([disabled]), [href], input, iframe, [tabindex="0"]')].filter((el) => el.offsetParent !== null)
  if (!els.length) return
  const first = els[0]
  const last = els[els.length - 1]
  if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}

// Opens/closes the player and remembers what opened it, for the case study page.
// The player is portalled to <body>: the page content sits in a low layer (z-index 1) and
// the player has to cover the nav bar, clock, eye and bottom buttons too.
export function useFilms(films) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const [open, setOpen] = useState(null) // { index, from }
  const play = useCallback((index, from) => setOpen({ index, from: from || document.activeElement }), [])
  const close = useCallback(() => setOpen(null), [])
  const setIndex = useCallback((index) => setOpen((o) => (o ? { ...o, index } : o)), [])
  const player = (accent) => mounted && createPortal(
    <AnimatePresence>
      {open && films?.length > 0 && (
        <FilmPlayer key="sv-film" films={films} index={open.index} onIndex={setIndex} onClose={close} accent={accent} returnFocus={open.from} />
      )}
    </AnimatePresence>,
    document.body,
  )
  return { play, player, isOpen: !!open }
}

/* ------------------------------------------------------------ styles */

// The films block lives inside the case study's .sv-cx (its pop-out styles and --accent);
// the player sets its own --accent.
export const FILMS_BLOCK_CSS = `
  .sv-fb-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
  .sv-fb-count { font-size: 11px; letter-spacing: 0.24em; text-transform: uppercase; opacity: 0.55; }
  .sv-fb-grid { list-style: none; margin: 0; padding: 0; display: grid; gap: clamp(16px, 2vw, 28px); grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sv-fb-grid.n1 { grid-template-columns: minmax(0, 1fr); }
  .sv-fb-grid.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sv-fb-card { display: flex; flex-direction: column; gap: 14px; width: 100%; padding: 0; border: 0; background: none; color: #fff; text-align: left; font: inherit; }
  .sv-fb-poster { position: relative; display: block; aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; background: #111; border: 1px solid rgba(255,255,255,0.14); }
  .sv-fb-poster img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 0.8s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s; opacity: 0.86; }
  .sv-fb-noposter { position: absolute; inset: 0; background: linear-gradient(135deg, #15153f, #000); }
  .sv-fb-play {
    position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; padding-left: 4px;
    background: #000; border: 1px solid rgba(255,255,255,0.35); color: #fff;
    transition: background 0.3s, border-color 0.3s, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .sv-fb-dur { position: absolute; right: 10px; bottom: 10px; padding: 4px 8px; border-radius: 6px; background: rgba(0,0,0,0.75); font-size: 11px; letter-spacing: 0.08em; }
  .sv-fb-meta { display: flex; gap: 12px; align-items: baseline; font-size: var(--body); line-height: 1.35; }
  .sv-fb-n { color: var(--accent); font-weight: 600; }
  .sv-fb-t { font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }
  .sv-fb-d { font-size: 13px; line-height: 1.5; opacity: 0.7; margin-top: -6px; }
  .sv-fb-card:hover .sv-fb-poster img, .sv-fb-card:focus-visible .sv-fb-poster img { transform: scale(1.04); opacity: 1; }
  .sv-fb-card:hover .sv-fb-play, .sv-fb-card:focus-visible .sv-fb-play { background: ${SV_BLUE}; border-color: ${SV_BLUE}; transform: scale(1.08); }
  .sv-fb-card:focus-visible { outline: none; }
  .sv-fb-card:focus-visible .sv-fb-poster { outline: 2px solid var(--accent); outline-offset: 3px; }
  @media (max-width: 899px) { .sv-fb-grid, .sv-fb-grid.n2 { grid-template-columns: minmax(0, 1fr); } }
  @media (min-width: 600px) and (max-width: 899px) { .sv-fb-grid.n3, .sv-fb-grid.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  /* the button on the first screen */
  .sv-fb-watch {
    display: inline-flex; align-items: center; gap: 12px; margin-top: 26px; padding: 13px 20px 13px 18px; border-radius: 999px;
    background: #000; border: 1px solid rgba(255,255,255,0.3); color: #fff; font: inherit; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase;
    transition: background 0.3s, border-color 0.3s;
  }
  .sv-fb-watch:hover, .sv-fb-watch:focus-visible { background: ${SV_BLUE}; border-color: ${SV_BLUE}; outline: none; }
  .sv-fb-watch small { font-size: inherit; opacity: 0.6; }
`

const PLAYER_CSS = `
  .sv-fp {
    position: fixed; inset: 0; z-index: 70; display: flex; align-items: center; justify-content: center;
    padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    background: rgba(0,0,0,0.86); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    font-family: ${MONO}; color: #fff; cursor: ${CURSOR};
  }
  .sv-fp * { cursor: ${CURSOR}; }
  .sv-fp-mod {
    --fpw: min(100%, 1480px, calc((100svh - 210px) * 16 / 9));
    width: var(--fpw); min-width: min(100%, 320px);
    background: #000; border: 1px solid rgba(255,255,255,0.16); border-radius: 18px; box-shadow: 0 40px 120px rgba(0,0,0,0.7);
    padding: clamp(14px, 1.6vw, 22px); outline: none; position: relative;
  }
  .sv-fp-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 2px clamp(12px, 1.4vw, 18px); }
  .sv-fp-titles { min-width: 0; }
  .sv-fp-kicker { display: block; font-size: 10px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--accent); }
  .sv-fp-title { margin: 6px 0 0; font-size: clamp(14px, 1.2vw, 18px); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sv-fp-x {
    flex: none; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: #000; border: 1px solid rgba(255,255,255,0.3); color: #fff; transition: background 0.3s, border-color 0.3s;
  }
  .sv-fp-x:hover, .sv-fp-x:focus-visible { background: ${SV_BLUE}; border-color: ${SV_BLUE}; outline: none; }

  .sv-fp-stage { position: relative; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden; background: #000; }
  .sv-fp-stage[data-full='1'] { border-radius: 0; aspect-ratio: auto; width: 100%; height: 100%; }
  .sv-fp-stage[data-hide='1'], .sv-fp-stage[data-hide='1'] * { cursor: none !important; }
  .sv-fp-video, .sv-fp-iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: #000; object-fit: contain; }
  .sv-fp-video::cue { font-family: ${MONO}; font-size: clamp(13px, 1.6vw, 20px); background: rgba(0,0,0,0.78); color: #fff; }

  .sv-fp-big {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border: 0; padding: 0;
    background: linear-gradient(0deg, rgba(0,0,0,0.35), rgba(0,0,0,0.05) 60%); color: #fff;
  }
  .sv-fp-big span {
    width: 84px; height: 84px; border-radius: 50%; display: flex; align-items: center; justify-content: center; padding-left: 5px;
    background: #000; border: 1px solid rgba(255,255,255,0.4); transition: background 0.3s, border-color 0.3s, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .sv-fp-big:hover span, .sv-fp-big:focus-visible span { background: ${SV_BLUE}; border-color: ${SV_BLUE}; transform: scale(1.06); }
  .sv-fp-big:focus-visible { outline: none; }
  .sv-fp-spin { position: absolute; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.2); border-top-color: #fff; animation: sv-fp-spin 0.8s linear infinite; pointer-events: none; }
  @keyframes sv-fp-spin { to { transform: rotate(360deg); } }

  .sv-fp-toast {
    position: absolute; left: 16px; top: 16px; display: flex; align-items: center; gap: 14px; padding: 10px 12px 10px 16px; border-radius: 999px;
    background: rgba(0,0,0,0.82); border: 1px solid rgba(255,255,255,0.2); font-size: 12px; letter-spacing: 0.06em;
  }
  .sv-fp-toast button { padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.35); background: none; color: #fff; font: inherit; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; }
  .sv-fp-toast button:hover, .sv-fp-toast button:focus-visible { background: ${SV_BLUE}; border-color: ${SV_BLUE}; outline: none; }

  .sv-fp-cover { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 24px; text-align: center; background: rgba(0,0,0,0.8); }
  .sv-fp-cover p { margin: 0; font-size: clamp(14px, 1.3vw, 18px); }
  .sv-fp-next { font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; font-size: clamp(16px, 2vw, 28px) !important; }
  .sv-fp-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 6px; }
  .sv-fp-btn { padding: 12px 20px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.35); background: #000; color: #fff; font: inherit; font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; transition: background 0.3s, border-color 0.3s; }
  .sv-fp-btn-on { border-color: var(--accent); }
  .sv-fp-btn:hover, .sv-fp-btn:focus-visible { background: ${SV_BLUE}; border-color: ${SV_BLUE}; outline: none; }

  .sv-fp-ctrl {
    position: absolute; left: 0; right: 0; bottom: 0; padding: 40px clamp(12px, 1.4vw, 20px) clamp(8px, 1vw, 14px);
    background: linear-gradient(0deg, rgba(0,0,0,0.85), rgba(0,0,0,0)); transition: opacity 0.35s, transform 0.35s;
  }
  .sv-fp-stage[data-hide='1'] .sv-fp-ctrl { opacity: 0; transform: translateY(8px); pointer-events: none; }
  .sv-fp-track { position: relative; height: 20px; display: flex; align-items: center; touch-action: none; outline: none; }
  .sv-fp-rail { position: relative; display: block; width: 100%; height: 3px; border-radius: 3px; background: rgba(255,255,255,0.22); overflow: hidden; transition: height 0.2s; }
  .sv-fp-track:hover .sv-fp-rail, .sv-fp-track[data-scrub='1'] .sv-fp-rail, .sv-fp-track:focus-visible .sv-fp-rail { height: 5px; }
  .sv-fp-buf { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(255,255,255,0.3); }
  .sv-fp-fill { position: absolute; left: 0; top: 0; bottom: 0; background: var(--accent); }
  .sv-fp-knob { position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 3px rgba(0,0,0,0.35); transform: scale(0); transition: transform 0.2s; }
  .sv-fp-track:hover .sv-fp-knob, .sv-fp-track[data-scrub='1'] .sv-fp-knob, .sv-fp-track:focus-visible .sv-fp-knob { transform: scale(1); }
  .sv-fp-track:focus-visible .sv-fp-knob { box-shadow: 0 0 0 3px var(--accent); }
  .sv-fp-tip { position: absolute; bottom: 22px; transform: translateX(-50%); padding: 4px 8px; border-radius: 6px; background: #000; border: 1px solid rgba(255,255,255,0.2); font-size: 11px; pointer-events: none; white-space: nowrap; }
  .sv-fp-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
  .sv-fp-group { display: flex; align-items: center; gap: 2px; min-width: 0; }
  .sv-fp-ib { width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 50%; background: none; color: #fff; transition: color 0.2s, background 0.2s; }
  .sv-fp-ib:hover:not(:disabled), .sv-fp-ib:focus-visible { color: ${SV_BLUE}; outline: none; }
  .sv-fp-ib:disabled { opacity: 0.3; }
  .sv-fp-cc { font: inherit; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; }
  .sv-fp-cc[data-on='1'] { color: var(--accent); }
  .sv-fp-time { margin-left: 8px; font-size: 12px; letter-spacing: 0.06em; white-space: nowrap; opacity: 0.85; }
  .sv-fp-time b { font-weight: 500; opacity: 1; }
  .sv-fp-vol { display: inline-flex; align-items: center; }
  .sv-fp-vol input {
    -webkit-appearance: none; appearance: none; width: 0; opacity: 0; height: 3px; margin: 0; border-radius: 3px; transition: width 0.25s, opacity 0.25s, margin 0.25s;
    background: linear-gradient(90deg, #fff var(--v), rgba(255,255,255,0.25) var(--v));
  }
  .sv-fp-vol:hover input, .sv-fp-vol:focus-within input { width: 72px; opacity: 1; margin: 0 10px 0 2px; }
  .sv-fp-vol input::-webkit-slider-thumb { -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: #fff; }
  .sv-fp-vol input::-moz-range-thumb { width: 11px; height: 11px; border: 0; border-radius: 50%; background: #fff; }

  .sv-fp-list { display: flex; gap: 8px; margin-top: clamp(12px, 1.4vw, 18px); overflow-x: auto; scrollbar-width: none; }
  .sv-fp-list::-webkit-scrollbar { display: none; }
  .sv-fp-item {
    flex: 1 1 0; min-width: 0; display: flex; align-items: baseline; gap: 10px; padding: 12px 14px; border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.14); background: none; color: rgba(255,255,255,0.7); font: inherit; font-size: 12px; text-align: left;
    transition: border-color 0.3s, color 0.3s, background 0.3s;
  }
  .sv-fp-item:hover, .sv-fp-item:focus-visible { color: #fff; border-color: rgba(255,255,255,0.4); outline: none; }
  .sv-fp-item[aria-current='true'] { color: #fff; border-color: var(--accent); background: rgba(255,255,255,0.04); }
  .sv-fp-item-n { color: var(--accent); font-weight: 600; }
  .sv-fp-item-t { flex: 1; min-width: 0; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sv-fp-item-d { opacity: 0.6; }

  @media (max-width: 767px) {
    .sv-fp { padding-left: max(8px, env(safe-area-inset-left)); padding-right: max(8px, env(safe-area-inset-right)); }
    .sv-fp-mod { --fpw: 100%; border-radius: 14px; padding: 12px; }
    .sv-fp-stage { border-radius: 8px; }
    .sv-fp-vol input { display: none; }
    .sv-fp-big span { width: 64px; height: 64px; }
    .sv-fp-item { flex: 0 0 auto; max-width: 70vw; }
    .sv-fp-ctrl { padding-top: 28px; }
    .sv-fp-ib { width: 36px; height: 36px; }
    .sv-fp-time { font-size: 11px; margin-left: 4px; }
  }
  /* phones on their side: the film takes the screen */
  @media (max-height: 500px) and (orientation: landscape) {
    .sv-fp { padding: 0; }
    .sv-fp-mod { --fpw: min(100%, calc(100svh * 16 / 9)); padding: 0; border: 0; border-radius: 0; }
    .sv-fp-top { position: absolute; z-index: 2; left: 0; right: 0; top: 0; padding: 10px 14px; background: linear-gradient(180deg, rgba(0,0,0,0.75), transparent); transition: opacity 0.35s; }
    .sv-fp-mod:has(.sv-fp-stage[data-hide='1']) .sv-fp-top { opacity: 0; pointer-events: none; }
    .sv-fp-stage { border-radius: 0; }
    .sv-fp-list { display: none; }
    .sv-fp-toast { top: auto; bottom: 86px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sv-fp-spin { animation-duration: 2s; }
    .sv-fp-ctrl, .sv-fp-big span, .sv-fb-play { transition: none; }
  }
`

export default FilmPlayer

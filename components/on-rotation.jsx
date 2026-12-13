'use client'

// ON ROTATION (Dec 2026): the five tracks the studio has on repeat, as a record player on the home page.
//
// Closed:  a small sleeve top left, mirroring the clock and toggle top right. The record slides out of
//          the sleeve and spins while music plays, so the player can be put away and keep going.
// Open:    a pop-out in the site's style. The record turns at 33⅓ (one turn every 1.8s) with the
//          track's sleeve as its label, and the tonearm swings on and off. Title typed out, artist,
//          progress, back / play / skip / mute, and the five tracks to pick from.
//
// Follows the site's house rules: the colour tokens (night mode turns the pop-out paper-white; the
// record stays black, like photography), the no-overshoot springs (components/motion.js), Reduce
// motion (the record stops spinning, nothing slides), the eye cursor, the intro (appears with the
// chrome), and works by keyboard and screen reader. It never starts by itself: music only plays when
// someone presses play. Lock-screen and headphone controls show the track and sleeve.
//
// Two ways to play (components/on-rotation-data.js → source):
//   'files'   our own audio files: everything above.
//   'spotify' Spotify's player plays the track, inside the pop-out (Spotify's rules: their player must
//             show). Spotify only loads after someone presses play. No mute in Spotify's player, so
//             mute pauses.

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { SPRING, FADE, haptic } from './motion'

const MONO = "'IBM Plex Mono', monospace"
const BLUE = '#5683DD'
const TYPE_CHARS = 3 // the site's typewriter speed (components/typed-sections.jsx)
const TYPE_MS = 12
const pad = (n) => String(n).padStart(2, '0')
const fmt = (s) => (isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : '0:00')
const spotifyUri = (url) => {
  const m = String(url || '').match(/track[/:]([A-Za-z0-9]{22})/)
  return m ? `spotify:track:${m[1]}` : null
}

/* ───────────────────────── engines: same controls, two ways to play ───────────────────────── */

function useFilesEngine(tracks, enabled) {
  const audio = useRef(null)
  const fadeRaf = useRef(0)
  const onEnded = useRef(() => {})
  const [state, setState] = useState({ index: 0, playing: false, muted: false, time: 0, dur: 0, loading: false })
  const set = (p) => setState((s) => ({ ...s, ...p }))

  const el = useCallback(() => {
    if (audio.current || !enabled) return audio.current
    const a = new Audio()
    a.preload = 'none'
    a.addEventListener('play', () => set({ playing: true }))
    a.addEventListener('pause', () => set({ playing: false }))
    a.addEventListener('waiting', () => set({ loading: true }))
    a.addEventListener('playing', () => set({ loading: false }))
    a.addEventListener('timeupdate', () => set({ time: a.currentTime }))
    a.addEventListener('durationchange', () => set({ dur: a.duration }))
    a.addEventListener('volumechange', () => set({ muted: a.muted }))
    a.addEventListener('ended', () => onEnded.current())
    audio.current = a
    return a
  }, [enabled])

  // a short fade in, so the music arrives rather than starts
  const fadeIn = (a) => {
    cancelAnimationFrame(fadeRaf.current)
    const t0 = performance.now()
    a.volume = 0
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 350)
      try { a.volume = k } catch {}
      if (k < 1) fadeRaf.current = requestAnimationFrame(step)
    }
    fadeRaf.current = requestAnimationFrame(step)
  }

  const load = useCallback((i, play) => {
    const a = el()
    if (!a) return
    const t = tracks[i]
    if (!a.src.endsWith(t.audio)) { a.src = t.audio; set({ time: 0, dur: t.duration || 0 }) }
    set({ index: i })
    if (play) { fadeIn(a); a.play().catch(() => set({ playing: false })) }
  }, [el, tracks])

  // a rotation: plays on to the next track, and from the last back to the first
  onEnded.current = () => load((state.index + 1) % tracks.length, true)

  useEffect(() => () => { cancelAnimationFrame(fadeRaf.current); audio.current?.pause(); audio.current = null }, [])

  return {
    ...state,
    canMute: true,
    canSeek: true,
    toggle: () => {
      const a = el()
      if (!a) return
      if (a.paused) load(state.index, true); else a.pause()
    },
    pause: () => audio.current?.pause(),
    select: (i) => load(i, true),
    next: () => load((state.index + 1) % tracks.length, true),
    prev: () => {
      const a = audio.current
      if (a && a.currentTime > 4) { a.currentTime = 0; return } // like every player: back once restarts
      load((state.index - 1 + tracks.length) % tracks.length, true)
    },
    toggleMute: () => { const a = el(); if (a) a.muted = !a.muted },
    seek: (r) => { const a = audio.current; if (a && isFinite(a.duration)) a.currentTime = r * a.duration },
  }
}

let spotifyApi = null
function loadSpotifyApi() {
  if (spotifyApi) return spotifyApi
  spotifyApi = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = (api) => resolve(api)
    const s = document.createElement('script')
    s.src = 'https://open.spotify.com/embed/iframe-api/v1'
    s.async = true
    s.onerror = () => { spotifyApi = null; reject(new Error('Spotify did not load')) }
    document.body.appendChild(s)
  })
  return spotifyApi
}

function useSpotifyEngine(tracks, enabled, mountRef) {
  const ctrl = useRef(null)
  const wantPlay = useRef(false)
  const [state, setState] = useState({ index: 0, playing: false, muted: false, time: 0, dur: 0, loading: false, failed: false, started: false, played: false })
  const set = (p) => setState((s) => ({ ...s, ...p }))

  const start = useCallback(async (i) => {
    const uri = spotifyUri(tracks[i].spotify)
    set({ index: i, started: true, loading: true })
    wantPlay.current = true
    if (ctrl.current) { ctrl.current.loadUri(uri); return }
    try {
      const api = await loadSpotifyApi()
      const host = mountRef.current
      if (!host) return
      const el = document.createElement('div')
      host.replaceChildren(el)
      api.createController(el, { uri, width: '100%', height: 80, theme: 'dark' }, (c) => {
        ctrl.current = c
        c.addListener('ready', () => { set({ loading: false }); if (wantPlay.current) c.play() })
        c.addListener('playback_update', (e) => {
          const d = e.data || {}
          set({ playing: !d.isPaused, time: (d.position || 0) / 1000, dur: (d.duration || 0) / 1000, loading: !!d.isBuffering, ...(d.isPaused ? {} : { played: true }) })
        })
      })
    } catch { set({ failed: true, loading: false }) }
  }, [tracks, mountRef])

  useEffect(() => () => { ctrl.current?.destroy?.(); ctrl.current = null }, [])

  return {
    ...state,
    canMute: false,
    canSeek: false,
    toggle: () => { if (!ctrl.current) start(state.index); else ctrl.current.togglePlay() },
    pause: () => ctrl.current?.pause(),
    select: (i) => start(i),
    next: () => start((state.index + 1) % tracks.length),
    prev: () => start((state.index - 1 + tracks.length) % tracks.length),
    toggleMute: () => ctrl.current?.togglePlay(), // Spotify's player has no mute: pause / resume
    seek: () => {},
  }
}

/* ───────────────────────── the pieces ───────────────────────── */

function Typed({ text, reduce }) {
  const [n, setN] = useState(reduce ? text.length : 0)
  useEffect(() => {
    if (reduce) { setN(text.length); return }
    setN(0)
    const t = setInterval(() => setN((k) => { if (k >= text.length) { clearInterval(t); return k } return k + TYPE_CHARS }), TYPE_MS)
    return () => clearInterval(t)
  }, [text, reduce])
  return <span aria-hidden="true">{text.slice(0, n)}{n < text.length && <i className="sv-rot-caret" />}</span>
}

function Record({ art, playing, size, still }) {
  return (
    <span className="sv-rot-record" data-on={playing && !still ? '1' : '0'} style={{ '--d': `${size}px` }} aria-hidden="true">
      <span className="sv-rot-disc">
        <span className="sv-rot-label">{art ? <img src={art} alt="" draggable={false} /> : null}</span>
      </span>
      <span className="sv-rot-sheen" />
    </span>
  )
}

const Icon = {
  play: <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><polygon points="1,1 1,15 13,8" fill="currentColor" /></svg>,
  pause: <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="1.5" y="1" width="3.5" height="14" fill="currentColor" /><rect x="9" y="1" width="3.5" height="14" fill="currentColor" /></svg>,
  next: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><polygon points="1,1.5 1,12.5 9.5,7" fill="currentColor" /><rect x="10.5" y="1.5" width="2" height="11" fill="currentColor" /></svg>,
  prev: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><polygon points="13,1.5 13,12.5 4.5,7" fill="currentColor" /><rect x="1.5" y="1.5" width="2" height="11" fill="currentColor" /></svg>,
  sound: (muted) => (
    <svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M1.5 5.5h3l4-3.5v12l-4-3.5h-3z" fill="currentColor" stroke="none" />
      {muted ? <path d="M12 5.5l4.5 5M16.5 5.5l-4.5 5" /> : <><path d="M11.5 5.2c.9.8 1.3 1.7 1.3 2.8s-.4 2-1.3 2.8" /><path d="M13.8 3c1.5 1.3 2.3 3 2.3 5s-.8 3.7-2.3 5" /></>}
    </svg>
  ),
  close: <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" /></svg>,
}

const Bars = ({ on }) => (
  <span className="sv-rot-bars" data-on={on ? '1' : '0'} aria-hidden="true"><i /><i /><i /></span>
)

/* ───────────────────────── the player ───────────────────────── */

// variant 'chip':   the sleeve top left that opens a pop-out (made for the home page; not live yet)
// variant 'inline': the player laid out in the page, as §10 on /index
export function OnRotation({ source = 'files', tracks = [], playlist = null, variant = 'chip' }) {
  const reduce = useReducedMotion()
  const spotifyMount = useRef(null)
  const files = useFilesEngine(tracks, source === 'files')
  const spotify = useSpotifyEngine(tracks, source === 'spotify', spotifyMount)
  const p = source === 'spotify' ? spotify : files
  const t = tracks[p.index] || tracks[0]

  const [open, setOpen] = useState(false)
  const chipRef = useRef(null)
  const panelRef = useRef(null)
  const panelId = useId()

  // Close: Escape (from inside), or a click elsewhere on the page. The music keeps playing.
  const close = useCallback((focusChip = true) => { setOpen(false); if (focusChip) chipRef.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!open) return
    const down = (e) => {
      if (panelRef.current?.contains(e.target) || chipRef.current?.contains(e.target)) return
      close(false)
    }
    document.addEventListener('pointerdown', down)
    const f = setTimeout(() => panelRef.current?.querySelector('.sv-rot-play')?.focus({ preventScroll: true }), 60)
    return () => { document.removeEventListener('pointerdown', down); clearTimeout(f) }
  }, [open, close])

  // Lock screen, headphones and media keys show the track and sleeve, and work the player.
  useEffect(() => {
    if (!('mediaSession' in navigator) || source !== 'files' || !t) return
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: t.title, artist: t.artist, album: 'Studio Veritas · On rotation',
        artwork: t.art ? [{ src: new URL(t.art, location.href).href, sizes: '600x600', type: 'image/jpeg' }] : [],
      })
      navigator.mediaSession.setActionHandler('play', () => p.toggle())
      navigator.mediaSession.setActionHandler('pause', () => p.pause())
      navigator.mediaSession.setActionHandler('nexttrack', () => p.next())
      navigator.mediaSession.setActionHandler('previoustrack', () => p.prev())
    } catch {}
  })

  // Leaving the page stops the music (the player only lives here).
  useEffect(() => () => { try { navigator.mediaSession.metadata = null } catch {} }, [])

  // Other sound on the page (an arcade game opening) asks the music to step aside.
  const pauseRef = useRef(p.pause); pauseRef.current = p.pause
  useEffect(() => {
    const stop = () => pauseRef.current()
    window.addEventListener('sv:pause-music', stop)
    return () => window.removeEventListener('sv:pause-music', stop)
  }, [])

  const act = (fn) => () => { haptic(); fn() }
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close() }
  }

  if (!t) return null
  const pct = p.dur ? Math.min(100, (p.time / p.dur) * 100) : 0
  const spinning = p.playing && !reduce

  const deck = (size) => (
    <div className="sv-rot-deck">
      <button type="button" className="sv-rot-platter" onClick={act(p.toggle)} aria-label={p.playing ? 'Pause' : `Play ${t.title}`} tabIndex={-1}>
        <Record art={t.art} playing={spinning} size={size} />
      </button>
      <svg className="sv-rot-arm" data-on={p.playing ? '1' : '0'} viewBox="0 0 60 150" aria-hidden="true">
        <circle cx="44" cy="14" r="11" className="sv-rot-arm-base" />
        <circle cx="44" cy="14" r="4" className="sv-rot-arm-pin" />
        <path d="M44 14 L44 104 L28 128" className="sv-rot-arm-rod" />
        <rect x="20" y="124" width="14" height="20" rx="2" transform="rotate(32 27 134)" className="sv-rot-arm-head" />
      </svg>
    </div>
  )

  const now = (
    <div className="sv-rot-now">
      <h3 className="sv-rot-title"><span className="sv-rot-sr">{t.title}</span><Typed text={t.title} reduce={reduce} /></h3>
      <p className="sv-rot-artist">{t.artist}</p>
    </div>
  )

  const progress = (
    <div
      className="sv-rot-progress"
      role={p.canSeek ? 'slider' : 'progressbar'}
      tabIndex={p.canSeek ? 0 : -1}
      aria-label="Position in the track"
      aria-valuemin={0}
      aria-valuemax={Math.round(p.dur) || 0}
      aria-valuenow={Math.round(p.time)}
      aria-valuetext={`${fmt(p.time)} of ${fmt(p.dur)}`}
      onPointerDown={(e) => {
        if (!p.canSeek || !p.dur) return
        const r = e.currentTarget.getBoundingClientRect()
        p.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))
      }}
      onKeyDown={(e) => {
        if (!p.canSeek || !p.dur) return
        if (e.key === 'ArrowRight') { e.preventDefault(); p.seek(Math.min(1, (p.time + 5) / p.dur)) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); p.seek(Math.max(0, (p.time - 5) / p.dur)) }
      }}
    >
      <span className="sv-rot-rail"><span style={{ width: `${pct}%` }} /></span>
      <span className="sv-rot-times"><span>{fmt(p.time)}</span><span>{p.dur ? `−${fmt(p.dur - p.time)}` : ''}</span></span>
    </div>
  )

  const ctrl = (
    <div className="sv-rot-ctrl">
      <span className="sv-rot-spacer" aria-hidden="true" />
      <button type="button" className="sv-rot-ib" onClick={act(p.prev)} aria-label="Previous track">{Icon.prev}</button>
      <button type="button" className="sv-rot-play" onClick={act(p.toggle)} aria-label={p.playing ? 'Pause' : 'Play'} data-loading={p.loading && p.playing ? '1' : '0'}>
        {p.playing ? Icon.pause : Icon.play}
      </button>
      <button type="button" className="sv-rot-ib" onClick={act(p.next)} aria-label="Next track">{Icon.next}</button>
      <button
        type="button"
        className="sv-rot-ib sv-rot-mute"
        onClick={act(p.toggleMute)}
        aria-label={p.canMute ? (p.muted ? 'Unmute' : 'Mute') : (p.playing ? 'Mute (pauses Spotify)' : 'Unmute (plays Spotify)')}
        aria-pressed={p.canMute ? p.muted : !p.playing && !!p.played}
      >
        {Icon.sound(p.canMute ? p.muted : (!p.playing && !!p.played))}
      </button>
    </div>
  )

  const spotifyBlock = source === 'spotify' && (
    <div className="sv-rot-spotify">
      <div ref={spotifyMount} className="sv-rot-spotify-mount" data-started={p.started ? '1' : '0'} />
      {!p.started && <p className="sv-rot-note">Plays through Spotify. Press play to load it. Not signed in to Spotify? You’ll hear 30-second previews.</p>}
      {p.failed && <p className="sv-rot-note" role="alert">Spotify didn’t load. Try the links below.</p>}
    </div>
  )

  const list = (
    <ol className="sv-rot-list" aria-label="The five">
      {tracks.map((x, i) => (
        <li key={`${x.title}-${i}`}>
          <button type="button" className="sv-rot-item" aria-current={i === p.index ? 'true' : undefined} onClick={act(() => (i === p.index ? p.toggle() : p.select(i)))}>
            <span className="sv-rot-n">{pad(i + 1)}</span>
            <span className="sv-rot-thumb">{x.art && <img src={x.art} alt="" loading="lazy" draggable={false} />}</span>
            <span className="sv-rot-meta"><b>{x.title}</b><span>{x.artist}</span></span>
            {i === p.index && p.playing ? <Bars on={!reduce} /> : <span className="sv-rot-d">{x.duration ? fmt(x.duration) : ''}</span>}
          </button>
        </li>
      ))}
    </ol>
  )

  const follow = (playlist || t.spotify) && (
    <a className="sv-rot-follow" href={playlist || t.spotify} target="_blank" rel="noopener noreferrer">
      {playlist ? 'Follow the playlist on Spotify' : 'Open on Spotify'} <span aria-hidden="true">↗</span>
    </a>
  )

  const live = <p className="sv-rot-sr" aria-live="polite">{p.playing ? `Now playing: ${t.title} by ${t.artist}` : ''}</p>

  if (variant === 'inline') {
    return (
      <div className="sv-rot sv-rot-inline" data-playing={p.playing ? '1' : '0'} role="region" aria-label="On rotation: music player">
        <style>{CSS}</style>
        {live}
        <div className="sv-rot-a">
          <div className="sv-rot-plinth">
            <span className="sv-rot-count">{pad(p.index + 1)} / {pad(tracks.length)}</span>
            {deck(300)}
          </div>
        </div>
        <div className="sv-rot-b">
          {now}
          {progress}
          {ctrl}
          {spotifyBlock}
          {list}
          {follow}
        </div>
      </div>
    )
  }

  return (
    <div className="sv-rot" data-sv-intro-step="2" data-open={open ? '1' : '0'} data-playing={p.playing ? '1' : '0'}>
      <style>{CSS}</style>

      {/* closed: the sleeve, record peeking out; out and spinning while it plays */}
      <button
        ref={chipRef}
        type="button"
        className="sv-rot-chip"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={p.playing ? `On rotation: playing ${t.title} by ${t.artist}. Open the player` : 'On rotation: the five tracks we have on repeat. Open the player'}
        onClick={() => { haptic(); setOpen((o) => !o) }}
      >
        <span className="sv-rot-mini">
          <Record art={t.art} playing={spinning} size={30} />
          <span className="sv-rot-sleeve">{t.art && <img src={t.art} alt="" draggable={false} />}</span>
        </span>
        <span className="sv-rot-chip-text">
          <span className="sv-rot-chip-k">On rotation</span>
          <span className="sv-rot-chip-t" aria-hidden="true">{p.playing ? `${t.title} · ${t.artist}` : `${tracks.length} tracks`}</span>
        </span>
        <Bars on={p.playing && !reduce} />
      </button>

      {live}

      <AnimatePresence>
        {open && (
          <motion.section
            ref={panelRef}
            id={panelId}
            className="sv-rot-panel"
            role="region"
            aria-label="On rotation: music player"
            onKeyDown={onKey}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            transition={reduce ? FADE : SPRING}
          >
            <header className="sv-rot-head">
              <span className="sv-rot-k">On rotation</span>
              <span className="sv-rot-count">{pad(p.index + 1)} / {pad(tracks.length)}</span>
              <button type="button" className="sv-rot-x" onClick={() => close()} aria-label="Put the player away (the music keeps playing)">{Icon.close}</button>
            </header>
            {deck(180)}
            {now}
            {progress}
            {ctrl}
            {spotifyBlock}
            {list}
            {follow}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ───────────────────────── styles ─────────────────────────
   Placement mirrors the clock and toggle (app/globals.css → .sv-daynight), on the left:
   phones: just under the nav bar · tablet/desktop: under the nav, at its left edge, level with
   the clock · 1600px+ (room beside the nav bar): the top-left corner, level with the nav bar. */
const CSS = `
  .sv-rot {
    --sv-nav-left: calc((100vw - min(900px, 100vw - 80px)) / 2);
    --ink: rgb(var(--sv-pop)); --on: rgb(var(--sv-on-pop));
    position: fixed; z-index: 45; top: 74px; left: max(16px, env(safe-area-inset-left));
    font-family: ${MONO};
  }
  /* the entrance sits on the chip, not the wrapper: a transform animation on the wrapper would trap
     the phone pop-out (position: fixed) inside it */
  .sv-rot-chip { animation: sv-rot-in .6s ease .3s both; }
  @keyframes sv-rot-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  @media (min-width: 768px) { .sv-rot { top: 120px; left: var(--sv-nav-left); } }
  @media (min-width: 1600px) { .sv-rot { top: 54px; left: 40px; } }
  .sv-rot-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

  /* ── closed: sleeve + record ── */
  .sv-rot-chip {
    display: flex; align-items: center; gap: 12px; padding: 6px 14px 6px 6px; margin: -6px 0 0 -6px; border: 0; border-radius: 999px;
    background: transparent; color: #000; font: inherit; text-align: left; -webkit-tap-highlight-color: transparent;
    transition: background-color .25s, color .25s;
  }
  html.sv-night .sv-rot-chip { color: #fff; }
  .sv-rot-chip:hover, .sv-rot-chip:focus-visible, .sv-rot[data-open='1'] .sv-rot-chip { background: var(--ink); color: var(--on); outline: none; }
  .sv-rot-chip:focus-visible { box-shadow: 0 0 0 2px ${BLUE}; }
  .sv-rot-mini { position: relative; width: 50px; height: 34px; flex: none; }
  .sv-rot-mini .sv-rot-record { position: absolute; left: 2px; top: 2px; transform: translateX(5px); transition: transform .5s cubic-bezier(.22,1,.36,1); }
  .sv-rot-chip:hover .sv-rot-mini .sv-rot-record, .sv-rot-chip:focus-visible .sv-rot-mini .sv-rot-record { transform: translateX(10px); }
  .sv-rot[data-playing='1'] .sv-rot-mini .sv-rot-record { transform: translateX(16px); }
  .sv-rot-sleeve { position: absolute; left: 0; top: 0; width: 34px; height: 34px; border-radius: 4px; overflow: hidden; background: #222; box-shadow: 0 0 0 1px rgb(255 255 255 / .18), 2px 0 6px rgb(0 0 0 / .35); }
  .sv-rot-sleeve img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .sv-rot-chip-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .sv-rot-chip-k { font-size: var(--sv-t-xs, 11px); font-weight: 600; letter-spacing: var(--sv-track-label, .16em); text-transform: uppercase; line-height: 1; }
  .sv-rot-chip-t { font-size: var(--sv-t-xs, 11px); line-height: 1; opacity: .7; max-width: 20ch; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (min-width: 768px) { .sv-rot-chip-k, .sv-rot-chip-t { font-size: 12px; } }

  /* ── the record (black in day and night: it's an object, like a photograph) ── */
  .sv-rot-record { position: relative; display: block; width: var(--d); height: var(--d); border-radius: 50%; flex: none; }
  .sv-rot-disc {
    position: absolute; inset: 0; border-radius: 50%;
    background:
      radial-gradient(circle, transparent 0 31%, rgb(255 255 255 / .05) 31.5% 32%, transparent 32.5%),
      repeating-radial-gradient(circle, #0b0b0b 0 1.2px, #161616 1.2px 2.1px),
      #0b0b0b;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .08), 0 10px 30px -12px rgb(0 0 0 / .8);
    animation: sv-rot-spin 1.8s linear infinite; animation-play-state: paused;
  }
  .sv-rot-record[data-on='1'] .sv-rot-disc { animation-play-state: running; }
  @keyframes sv-rot-spin { to { transform: rotate(360deg); } }
  .sv-rot-label { position: absolute; left: 31%; top: 31%; width: 38%; height: 38%; border-radius: 50%; overflow: hidden; background: ${BLUE}; }
  .sv-rot-label img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .sv-rot-label::after { content: ''; position: absolute; left: 50%; top: 50%; width: 9%; height: 9%; min-width: 3px; min-height: 3px; transform: translate(-50%, -50%); border-radius: 50%; background: #0b0b0b; box-shadow: 0 0 0 1px rgb(255 255 255 / .25); }
  /* the light stays put while the record turns under it */
  .sv-rot-sheen { position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
    background: conic-gradient(from 30deg, transparent 0 12%, rgb(255 255 255 / .10) 16%, transparent 22% 62%, rgb(255 255 255 / .07) 66%, transparent 72%); }

  /* ── open ── */
  .sv-rot-panel {
    position: absolute; top: calc(100% + 12px); left: -6px; width: 340px; max-width: calc(100vw - 32px);
    max-height: calc(100svh - 250px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none;
    padding: 18px; border-radius: 18px; background: var(--ink); color: var(--on);
    border: 1px solid rgb(var(--sv-on-pop) / .14); box-shadow: 0 30px 80px -30px rgb(0 0 0 / .75);
    transform-origin: 24px 0;
  }
  .sv-rot-panel::-webkit-scrollbar { display: none; }
  html.sv-night .sv-rot-panel { box-shadow: 0 0 0 1px rgb(255 255 255 / .1), 0 18px 40px -20px rgb(0 0 0 / .9); }
  @media (min-width: 1600px) { .sv-rot-panel { width: 360px; max-height: calc(100svh - 200px); } }
  .sv-rot-head { display: flex; align-items: center; gap: 10px; }
  .sv-rot-k { font-size: var(--sv-t-xs, 11px); font-weight: 600; letter-spacing: var(--sv-track-label, .16em); text-transform: uppercase; color: ${BLUE}; }
  .sv-rot-count { font-size: var(--sv-t-xs, 11px); letter-spacing: .08em; opacity: .55; font-variant-numeric: tabular-nums; }
  .sv-rot-x { margin-left: auto; width: 36px; height: 36px; margin-right: -6px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; border: 1px solid rgb(var(--sv-on-pop) / .3); background: none; color: inherit; transition: background-color .2s, border-color .2s, color .2s; }
  .sv-rot-x:hover, .sv-rot-x:focus-visible { background: ${BLUE}; border-color: ${BLUE}; color: #fff; outline: none; }

  .sv-rot-deck { position: relative; display: flex; justify-content: center; padding: 16px 0 8px; }
  .sv-rot-platter { padding: 0; border: 0; background: none; border-radius: 50%; }
  .sv-rot-arm { position: absolute; top: 4px; right: 12px; width: 52px; height: 130px; transform-origin: 38px 12px; transform: rotate(-10deg);
    transition: transform .9s cubic-bezier(.22,1,.36,1); pointer-events: none; }
  .sv-rot-arm[data-on='1'] { transform: rotate(19deg); } /* needle on the outer grooves */
  .sv-rot-arm-base { fill: rgb(var(--sv-on-pop) / .12); stroke: rgb(var(--sv-on-pop) / .35); }
  .sv-rot-arm-pin { fill: rgb(var(--sv-on-pop) / .7); }
  .sv-rot-arm-rod { fill: none; stroke: rgb(var(--sv-on-pop) / .85); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .sv-rot-arm-head { fill: rgb(var(--sv-on-pop) / .9); }

  .sv-rot-now { margin-top: 8px; min-height: 52px; }
  .sv-rot-title { margin: 0; font-size: 16px; line-height: 1.3; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }
  .sv-rot-caret { display: inline-block; width: .55em; height: 1em; margin-left: 2px; vertical-align: -2px; background: ${BLUE}; }
  .sv-rot-artist { margin: 4px 0 0; font-size: var(--sv-t-sm, 12px); opacity: .65; }

  .sv-rot-progress { margin-top: 12px; outline: none; touch-action: none; }
  .sv-rot-progress[role='slider'] { padding: 6px 0; margin-top: 6px; }
  .sv-rot-rail { display: block; height: 3px; border-radius: 3px; background: rgb(var(--sv-on-pop) / .16); overflow: hidden; transition: height .2s; }
  .sv-rot-rail > span { display: block; height: 100%; background: ${BLUE}; }
  .sv-rot-progress[role='slider']:hover .sv-rot-rail, .sv-rot-progress:focus-visible .sv-rot-rail { height: 5px; }
  .sv-rot-progress:focus-visible { box-shadow: 0 0 0 2px ${BLUE}; border-radius: 4px; }
  .sv-rot-times { display: flex; justify-content: space-between; margin-top: 6px; font-size: 11px; opacity: .55; font-variant-numeric: tabular-nums; }

  /* mute sits apart on the right; an empty twin on the left keeps play in the centre */
  .sv-rot-ctrl { display: grid; grid-template-columns: 44px 1fr 44px 56px 44px 1fr 44px; align-items: center; column-gap: 8px; margin-top: 8px; }
  .sv-rot-ctrl > :nth-child(2) { grid-column: 3; } .sv-rot-ctrl > :nth-child(3) { grid-column: 4; }
  .sv-rot-ctrl > :nth-child(4) { grid-column: 5; } .sv-rot-ctrl > :nth-child(5) { grid-column: 7; }
  .sv-rot-ib { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; transition: color .2s, background-color .2s; }
  .sv-rot-ib:hover, .sv-rot-ib:focus-visible { color: ${BLUE}; outline: none; }
  .sv-rot-ib:focus-visible { box-shadow: 0 0 0 2px ${BLUE}; }
  .sv-rot-ib[aria-pressed='true'] { color: ${BLUE}; }
  .sv-rot-play { width: 56px; height: 56px; display: inline-flex; align-items: center; justify-content: center; padding: 0 0 0 2px; border-radius: 50%;
    border: 1px solid rgb(var(--sv-on-pop) / .35); background: var(--on); color: var(--ink); transition: background-color .25s, border-color .25s, color .25s; }
  .sv-rot[data-playing='1'] .sv-rot-play { padding: 0; }
  .sv-rot-play:hover, .sv-rot-play:focus-visible { background: ${BLUE}; border-color: ${BLUE}; color: #fff; outline: none; }
  .sv-rot-play[data-loading='1'] { animation: sv-rot-wait 1.2s ease-in-out infinite; }
  @keyframes sv-rot-wait { 50% { opacity: .55; } }

  .sv-rot-spotify { margin-top: 12px; }
  .sv-rot-spotify-mount[data-started='0'] { display: none; }
  .sv-rot-spotify-mount iframe { display: block; border-radius: 12px; }
  .sv-rot-note { margin: 6px 0 0; font-size: 11px; line-height: 1.5; opacity: .6; }

  .sv-rot-list { list-style: none; margin: 14px 0 0; padding: 12px 0 0; border-top: 1px solid rgb(var(--sv-on-pop) / .12); display: grid; gap: 2px; }
  .sv-rot-item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 7px 8px; border: 0; border-radius: 10px; background: none; color: inherit; font: inherit; text-align: left; transition: background-color .2s; }
  .sv-rot-item:hover, .sv-rot-item:focus-visible { background: rgb(var(--sv-on-pop) / .07); outline: none; }
  .sv-rot-item:focus-visible { box-shadow: inset 0 0 0 1px ${BLUE}; }
  .sv-rot-n { width: 18px; font-size: 11px; font-weight: 600; opacity: .45; font-variant-numeric: tabular-nums; }
  .sv-rot-item[aria-current='true'] .sv-rot-n { color: ${BLUE}; opacity: 1; }
  .sv-rot-thumb { width: 32px; height: 32px; flex: none; border-radius: 4px; overflow: hidden; background: rgb(var(--sv-on-pop) / .1); }
  .sv-rot-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .sv-rot-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .sv-rot-meta b { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sv-rot-meta span { font-size: 11px; opacity: .55; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sv-rot-d { font-size: 11px; opacity: .45; font-variant-numeric: tabular-nums; }

  .sv-rot-bars { display: inline-flex; align-items: flex-end; gap: 2px; width: 14px; height: 12px; flex: none; }
  .sv-rot-chip .sv-rot-bars { display: none; }
  .sv-rot[data-playing='1'] .sv-rot-chip .sv-rot-bars { display: inline-flex; }
  .sv-rot-bars i { width: 3px; height: 40%; background: ${BLUE}; border-radius: 1px; }
  .sv-rot-bars[data-on='1'] i { animation: sv-rot-eq .9s ease-in-out infinite; }
  .sv-rot-bars[data-on='1'] i:nth-child(2) { animation-delay: -.3s; }
  .sv-rot-bars[data-on='1'] i:nth-child(3) { animation-delay: -.6s; }
  @keyframes sv-rot-eq { 0%, 100% { height: 30%; } 50% { height: 100%; } }

  .sv-rot-follow { display: inline-flex; gap: 6px; margin-top: 12px; padding: 4px 0; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: inherit; text-decoration: none; opacity: .7; transition: opacity .2s, color .2s; }
  .sv-rot-follow:hover, .sv-rot-follow:focus-visible { opacity: 1; color: ${BLUE}; outline: none; }

  /* phones: the pop-out takes the width of the screen */
  @media (max-width: 767px) {
    .sv-rot-panel { position: fixed; top: 128px; left: max(16px, env(safe-area-inset-left)); right: max(16px, env(safe-area-inset-right)); width: auto; max-width: none; max-height: calc(100svh - 200px); }
  }
  /* phones share the row with the clock: the chip keeps just the record (and the bars while playing),
     the words come back where there's room */
  @media (max-width: 767px) { .sv-rot-chip-t { display: none; } .sv-rot-chip { padding-right: 10px; } }
  @media (max-width: 429px) { .sv-rot-chip-text { display: none; } .sv-rot-chip { gap: 8px; } }

  /* Reduce motion: nothing turns, slides or pulses */
  @media (prefers-reduced-motion: reduce) {
    .sv-rot-chip, .sv-rot-play[data-loading='1'] { animation: none; }
    .sv-rot-disc { animation: none; }
    .sv-rot-arm, .sv-rot-mini .sv-rot-record { transition: none; }
    .sv-rot-bars i { animation: none !important; height: 70%; }
  }

  /* ── inline: §10 on /index. Ink and paper follow the index sheet (.svx tokens), in day and night.
     Rules are prefixed with .sv-rot-inline so the index's own button reset doesn't win. ── */
  .sv-rot-inline { position: static; --sv-on-pop: 11 11 14; --on: var(--x-ink, #0b0b0e); --ink: var(--x-paper2, #f2f2ef); color: var(--x-ink, #0b0b0e);
    display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(20px, 3vw, 40px); align-items: start; }
  html.sv-night .sv-rot-inline { --sv-on-pop: 241 241 241; }
  /* at night the record would vanish into the dark plinth: a faint rim of light, like a lamp on vinyl */
  html.sv-night .sv-rot-inline .sv-rot-disc { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .22), 0 0 0 1px rgb(255 255 255 / .06), 0 18px 50px -18px rgb(0 0 0 / .9);
    background: radial-gradient(circle, transparent 0 31%, rgb(255 255 255 / .08) 31.5% 32%, transparent 32.5%), repeating-radial-gradient(circle, #111 0 1.2px, #1e1e1e 1.2px 2.1px), #111; }
  .sv-rot-inline .sv-rot-plinth { position: relative; aspect-ratio: 1 / 1; display: grid; place-items: center; border: 1px solid var(--x-line, rgba(11,11,30,.14)); border-radius: 6px; background: var(--x-paper2, #f2f2ef); }
  .sv-rot-inline .sv-rot-plinth .sv-rot-count { position: absolute; left: 14px; top: 12px; }
  .sv-rot-inline .sv-rot-deck { width: 100%; padding: 0; }
  .sv-rot-inline .sv-rot-record { --d: min(300px, 72%) !important; width: min(300px, 72%); height: auto; aspect-ratio: 1 / 1; }
  .sv-rot-inline .sv-rot-platter { width: 100%; display: grid; place-items: center; background: none; border: 0; }
  .sv-rot-inline .sv-rot-arm { top: 6%; right: 7%; width: 18%; height: auto; aspect-ratio: 52 / 130; }
  .sv-rot-inline .sv-rot-now { margin-top: 0; }
  .sv-rot-inline .sv-rot-title { font-family: 'IBM Plex Mono', monospace; font-size: 20px; }
  .sv-rot-inline .sv-rot-play { background: var(--on); color: var(--ink); border: 1px solid rgb(var(--sv-on-pop) / .35); width: 56px; height: 56px; padding: 0 0 0 2px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
  .sv-rot-inline[data-playing='1'] .sv-rot-play { padding: 0; }
  .sv-rot-inline .sv-rot-play:hover, .sv-rot-inline .sv-rot-play:focus-visible { background: ${BLUE}; border-color: ${BLUE}; color: #fff; }
  .sv-rot-inline .sv-rot-ib { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; }
  .sv-rot-inline .sv-rot-ib:hover, .sv-rot-inline .sv-rot-ib:focus-visible, .sv-rot-inline .sv-rot-ib[aria-pressed='true'] { color: ${BLUE}; }
  .sv-rot-inline .sv-rot-ctrl { justify-items: center; }
  .sv-rot-inline .sv-rot-item { width: 100%; display: flex; align-items: center; gap: 12px; padding: 9px 10px; border-radius: 6px; text-align: left; }
  .sv-rot-inline .sv-rot-item:hover, .sv-rot-inline .sv-rot-item:focus-visible { background: rgb(var(--sv-on-pop) / .06); }
  .sv-rot-inline .sv-rot-thumb { width: 40px; height: 40px; }
  .sv-rot-inline .sv-rot-meta b { font-size: 13px; }
  .sv-rot-inline .sv-rot-list { border-top-color: var(--x-line, rgba(11,11,30,.14)); }
  @media (max-width: 899px) {
    .sv-rot-inline { grid-template-columns: minmax(0, 1fr); }
    .sv-rot-inline .sv-rot-plinth { max-width: 440px; width: 100%; margin: 0 auto; }
  }
`

export default OnRotation

'use client'

// §09 Arcade — only on /index. Three cabinets (Shoot, Jump, Drive); each opens its game full screen.
// The games are the Studio Veritas Arcade builds in public/arcade/ (self-contained canvas games with
// their own chiptune engine, music.js). They run in a frame so nothing in a game can touch the page;
// ESC on a game's title screen, its ◀ INDEX link or the × here brings you back.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { startPreviews } from './site-index-previews'

const GAMES = [
  {
    id: 'shoot', marquee: 'SHOOT', title: 'Truth Invaders', src: '/arcade/invaders.html',
    blurb: 'Clear the noise. Bust the big lie. The original 404 game.',
    facts: ['3 levels', 'Boss fight', 'Secret prize'],
    keys: '← → move · ↑ / Space fire', touch: 'Touch: hold + drag, auto-fire',
  },
  {
    id: 'jump', marquee: 'JUMP', title: 'Veritasaurus', src: '/arcade/rex.html',
    blurb: 'A small dinosaur with a big appetite for truth. Collect bites and meat, reach the nest.',
    facts: ['5 levels', 'Bites + meat', 'Rising difficulty'],
    keys: '← → run · ↑ / Space jump (hold = higher)', touch: 'Touch: ◀ ▶ + JUMP',
  },
  {
    id: 'drive', marquee: 'DRIVE', title: 'Veritas Run', src: '/arcade/run.html',
    blurb: 'Outrun the noise. Dodge the clutter down the coast, through the canyon and into the city.',
    facts: ['3 levels', '3 vehicles', 'Traffic + obstacles'],
    keys: '← → steer · ↑ gas · ↓ brake', touch: 'Touch: auto-gas, ◀ ▶ + BRAKE',
  },
]

export function Arcade() {
  const refs = { shoot: useRef(null), jump: useRef(null), drive: useRef(null) }
  const [game, setGame] = useState(null)
  const [mounted, setMounted] = useState(false)
  const frame = useRef(null)
  const lastFocus = useRef(null)
  useEffect(() => setMounted(true), [])

  useEffect(() => startPreviews({ shoot: refs.shoot.current, jump: refs.jump.current, drive: refs.drive.current }), []) // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => {
    setGame(null)
    if (window.location.hash.startsWith('#play-')) history.replaceState(null, '', window.location.pathname + '#arcade')
    lastFocus.current?.focus?.({ preventScroll: true })
  }, [])
  const open = useCallback((g) => {
    lastFocus.current = document.activeElement
    setGame(g)
    history.replaceState(null, '', '#play-' + g.id)
  }, [])

  // deep links: /index#play-shoot, #play-jump, #play-drive
  useEffect(() => {
    const route = () => { const h = window.location.hash.slice(1); const g = GAMES.find((x) => 'play-' + x.id === h); if (g) setGame(g) }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])

  // a game asks to leave (ESC on its title screen, or its ◀ INDEX link)
  useEffect(() => {
    const on = (e) => { if (e.origin === window.location.origin && e.data?.sv === 'arcade-exit') close() }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [close])

  // while playing: lock the page, focus the game, ESC on the page itself closes
  useEffect(() => {
    if (!game) return
    window.dispatchEvent(new Event('sv:pause-music')) // the On rotation record steps aside for the game's own soundtrack
    const html = document.documentElement
    const prev = [document.body.style.overflow, html.style.overflow]
    document.body.style.overflow = 'hidden'; html.style.overflow = 'hidden'
    const key = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev[0]; html.style.overflow = prev[1] }
  }, [game, close])

  return (
    <>
      <div className="svx-arc-row">
        {GAMES.map((g) => (
          <button key={g.id} className="svx-cab" onClick={() => open(g)} aria-label={`Play ${g.title}`}>
            <span className="svx-marq">{g.marquee}</span>
            <span className="svx-scr"><canvas ref={refs[g.id]} width={160} height={120} aria-hidden="true" /></span>
            <span className="svx-cab-b">
              <b>{g.title}</b>
              <span className="svx-cab-p">{g.blurb}</span>
              <span className="svx-facts">{g.facts.map((f) => <i key={f}>{f}</i>)}</span>
              <span className="svx-keys">{g.keys}<br />{g.touch}</span>
              <span className="svx-play">PLAY</span>
            </span>
          </button>
        ))}
      </div>
      <p className="svx-fig">Fig. 10 — Three cabinets. Sound on: M toggles sound, N toggles music. ESC to leave.</p>

      {mounted && createPortal(
        <div className={`svx-game ${game ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label={game ? `${game.title}, a Studio Veritas arcade game` : 'Arcade'}>
          {game && (
            <>
              <iframe
                key={game.id}
                ref={frame}
                src={game.src}
                title={game.title}
                allow="autoplay; fullscreen"
                onLoad={() => { try { frame.current?.focus(); frame.current?.contentWindow?.focus() } catch (e) { /* noop */ } }}
              />
              <button className="svx-game-x" onClick={close} aria-label={`Close ${game.title}`}>× CLOSE</button>
            </>
          )}
        </div>,
        document.body
      )}
    </>
  )
}

export default Arcade

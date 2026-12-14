'use client'

// §11 Merch — only on /index. A tile per item; clicking one opens its detail pop-out (gallery,
// price, what it's made from, sizes, buy). All copy, prices and images: components/merch-data.js.
// Deep link: /index#merch-<id> opens that item.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PROCESS_ICON_SRC } from './media'
import { CONTACT_EMAIL } from './site-chrome'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const money = (n, currency) => new Intl.NumberFormat('en-NL', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)

function Typed({ text }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (reduced()) { setN(text.length); return }
    setN(0)
    let i = 0
    const id = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(id) }, 38)
    return () => clearInterval(id)
  }, [text])
  return (
    <h3 aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      {n < text.length && <span className="svx-caret" aria-hidden="true" />}
    </h3>
  )
}

function Placeholder({ small = false }) {
  return (
    <div className={`svx-mph ${small ? 'sm' : ''}`}>
      <img className="svx-inv" src={PROCESS_ICON_SRC} alt="" />
      <span>Image coming</span>
    </div>
  )
}

function Detail({ item, currency, note, onClose }) {
  const [img, setImg] = useState(0)
  const [size, setSize] = useState('')
  const [colour, setColour] = useState(item.colours[0] || '')
  const [nudge, setNudge] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => { closeRef.current?.focus({ preventScroll: true }) }, [])

  const im = item.images[img]
  const buy = () => {
    if (!size) { setNudge(true); return }
    if (item.buyUrl) {
      const u = new URL(item.buyUrl, window.location.href)
      u.searchParams.set('size', size)
      if (colour) u.searchParams.set('colour', colour)
      window.open(u.toString(), '_blank', 'noopener')
      return
    }
    const subject = `Order: ${item.name} (${size}${colour ? `, ${colour}` : ''})`
    const body = `Hi Studio Veritas,\n\nI'd like to order:\n\n${item.name}, ${item.type}\nColour: ${colour}\nSize: ${size}\nPrice: ${money(item.price, currency)}\n\nName:\nShipping address:\n\nThanks!`
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div className="svx-mx-card svx-mod" onClick={(e) => e.stopPropagation()}>
      <button ref={closeRef} className="svx-mx-x" onClick={onClose} aria-label="Close">×</button>

      <div className="svx-mx-g">
        <div className="svx-mx-im">
          {im ? <img key={im.src} src={im.src} srcSet={im.srcSet || undefined} sizes="(max-width: 860px) 100vw, 560px" alt={im.alt || item.name} /> : <Placeholder />}
        </div>
        {item.images.length > 1 && (
          <div className="svx-mx-th" role="group" aria-label="Images">
            {item.images.map((t, i) => (
              <button key={t.src} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={t.label || `Image ${i + 1}`} aria-pressed={i === img}>
                <img src={t.src} alt="" />
              </button>
            ))}
          </div>
        )}
        <p className="svx-mx-fig">{im?.label ? `${item.name} — ${im.label}.` : 'Photography coming soon.'}</p>
      </div>

      <div className="svx-mx-d">
        <p className="svx-mx-k">{item.type} · {item.edition} · Index only</p>
        <Typed text={item.name} />
        <p className="svx-mx-price">{money(item.price, currency)}</p>
        <p className="svx-mx-blurb">{item.blurb}</p>

        {item.colours.length > 0 && (
          <div className="svx-mx-opt">
            <span>Colour</span>
            <div role="radiogroup" aria-label="Colour">
              {item.colours.map((c) => (
                <button key={c} role="radio" aria-checked={colour === c} className={colour === c ? 'on' : ''} onClick={() => setColour(c)}>{c}</button>
              ))}
            </div>
          </div>
        )}
        <div className={`svx-mx-opt ${nudge && !size ? 'nudge' : ''}`}>
          <span>Size{nudge && !size ? ' — pick one' : ''}</span>
          <div role="radiogroup" aria-label="Size">
            {item.sizes.map((s) => (
              <button key={s} role="radio" aria-checked={size === s} className={size === s ? 'on' : ''} onClick={() => { setSize(s); setNudge(false) }}>{s}</button>
            ))}
          </div>
        </div>

        <dl className="svx-mx-spec">
          {item.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>

        <button className="svx-mx-buy" onClick={buy}>
          {item.buyUrl ? `Buy — ${money(item.price, currency)}` : `Order — ${money(item.price, currency)}`}
          <span aria-hidden="true">→</span>
        </button>
        <p className="svx-mx-note">{note}{item.buyUrl ? '' : ' Ordering opens an email to the studio; we reply with payment and delivery.'}</p>
      </div>
    </div>
  )
}

export function Merch({ merch }) {
  const [open, setOpen] = useState(null)
  const [mounted, setMounted] = useState(false)
  const last = useRef(null)
  useEffect(() => setMounted(true), [])
  const items = merch.items

  const show = useCallback((id, from) => {
    if (!items.some((i) => i.id === id)) return
    if (from) last.current = from
    setOpen(id)
    if (window.location.hash !== '#merch-' + id) history.replaceState(null, '', '#merch-' + id)
  }, [items])
  const close = useCallback(() => {
    setOpen(null)
    history.replaceState(null, '', window.location.pathname + '#merch')
    last.current?.focus({ preventScroll: true })
  }, [])

  // deep links: #merch-<id>
  useEffect(() => {
    const route = () => { const h = window.location.hash.slice(1); if (h.startsWith('merch-')) show(h.slice(6)) }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [show])

  // Escape closes; page behind doesn't scroll
  useEffect(() => {
    if (!open) return
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    window.addEventListener('keydown', key, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', key, true); document.body.style.overflow = prev }
  }, [open, close])

  const item = items.find((i) => i.id === open)

  return (
    <>
      <div className="svx-mg">
        {items.map((it, n) => {
          const im = it.images[0]
          return (
            <button key={it.id} className="svx-mt" onClick={(e) => show(it.id, e.currentTarget)} aria-haspopup="dialog" aria-label={`${it.name}, ${it.type}, ${money(it.price, merch.currency)}. View details`}>
              <div className="svx-mt-im">
                {im ? <img src={im.src} srcSet={im.srcSet || undefined} sizes="(max-width: 700px) 100vw, 460px" alt="" loading="lazy" /> : <Placeholder small />}
                <span className="svx-mt-tag">Index only</span>
                <span className="svx-mt-ov">View details →</span>
              </div>
              <div className="svx-mt-meta">
                <em>{String(n + 1).padStart(2, '0')}</em>
                <span><b>{it.name}</b><span>{it.type}</span></span>
                <b className="svx-mt-p">{money(it.price, merch.currency)}</b>
              </div>
            </button>
          )
        })}
      </div>

      {mounted && createPortal(
        <div className={`svx-mx ${item ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label={item ? `${item.name} — details` : 'Merch'} data-sv-modal={item ? 'open' : undefined} onClick={close}>
          {item && <Detail key={item.id} item={item} currency={merch.currency} note={merch.note} onClose={close} />}
        </div>,
        document.body
      )}
    </>
  )
}

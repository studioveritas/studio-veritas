'use client'

// §11 Merch — only on /index. A tile per item shows one image; rolling over it steps through the
// item's other views (front, back, detail). Clicking opens its detail pop-out (gallery, price,
// what it's made from, sizes, pre-order). All copy, prices and images: components/merch-data.js.
// Deep link: /index#merch-<id> opens that item.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PROCESS_ICON_SRC } from './media'
import { CONTACT_EMAIL } from './site-chrome'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const DAY = 864e5
// days left until pre-orders close (null on the server, so nothing mismatches while hydrating)
function useClosing(closes) {
  const [left, setLeft] = useState(null)
  useEffect(() => {
    const t = () => setLeft(new Date(closes).getTime() - Date.now())
    t()
    const id = setInterval(t, 60e3)
    return () => clearInterval(id)
  }, [closes])
  return left == null ? { known: false, open: true, days: null } : { known: true, open: left > 0, days: Math.max(0, Math.ceil(left / DAY)) }
}
const daysLabel = (d) => (d <= 1 ? 'Last day' : `${d} days left`)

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

function Detail({ item, currency, note, availability, preorders, gift, closing, onClose }) {
  const [img, setImg] = useState(0)
  const [size, setSize] = useState('')
  const [colour, setColour] = useState(item.colours[0] || '')
  const [nudge, setNudge] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => { closeRef.current?.focus({ preventScroll: true }) }, [])

  const im = item.images[img]
  const buy = () => {
    const needsSize = item.sizes.length > 0
    if (needsSize && !size) { setNudge(true); return }
    const what = [size, colour].filter(Boolean).join(', ')
    if (item.buyUrl && closing.open) {
      const u = new URL(item.buyUrl, window.location.href)
      if (size) u.searchParams.set('size', size)
      if (colour) u.searchParams.set('colour', colour)
      window.open(u.toString(), '_blank', 'noopener')
      return
    }
    const subject = `${closing.open ? 'Pre-order' : 'Enquiry'}: ${item.name}${what ? ` (${what})` : ''}`
    const free = item.kind === 'garment' && gift ? `+ ${gift.short} (free)\n` : ''
    const body = closing.open
      ? `Hi Studio Veritas,\n\nI'd like to pre-order:\n\n${item.name}, ${item.type}\n${colour ? `Colour: ${colour}\n` : ''}${size ? `Size: ${size}\n` : ''}Price: ${money(item.price, currency)}\n${free}\nPlease send me payment details.\n\nName:\nShipping address:\n\nThanks!`
      : `Hi Studio Veritas,\n\nPre-orders have closed, but I'm interested in:\n\n${item.name}, ${item.type}\n${size ? `Size: ${size}\n` : ''}\nPlease let me know when it's available.\n\nThanks!`
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div className="svx-mx-card svx-mod" onClick={(e) => e.stopPropagation()}>
      <button ref={closeRef} className="svx-mx-x" onClick={onClose} aria-label="Close">×</button>

      <div className="svx-mx-g">
        <div className="svx-mx-im">
          {im ? <img key={im.src} className={im.fit === 'contain' ? 'fit' : ''} src={im.src} srcSet={im.srcSet || undefined} sizes="(max-width: 860px) 100vw, 560px" alt={im.alt || item.name} /> : <Placeholder />}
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
        <p className="svx-mx-k">{item.type} · {closing.open ? 'Pre-order' : 'Pre-orders closed'} · Index only</p>
        <Typed text={item.name} />
        <p className="svx-mx-price">{money(item.price, currency)}</p>
        <p className="svx-mx-blurb">{item.blurb}</p>

        {item.colours.length > 1 && (
          <div className="svx-mx-opt">
            <span>Colour</span>
            <div role="radiogroup" aria-label="Colour">
              {item.colours.map((c) => (
                <button key={c} role="radio" aria-checked={colour === c} className={colour === c ? 'on' : ''} onClick={() => setColour(c)}>{c}</button>
              ))}
            </div>
          </div>
        )}
        {item.sizes.length > 0 && <div className={`svx-mx-opt ${nudge && !size ? 'nudge' : ''}`}>
          <span>Size{nudge && !size ? ' — pick one' : ''}</span>
          <div role="radiogroup" aria-label="Size">
            {item.sizes.map((s) => (
              <button key={s} role="radio" aria-checked={size === s} className={size === s ? 'on' : ''} onClick={() => { setSize(s); setNudge(false) }}>{s}</button>
            ))}
          </div>
        </div>}

        <dl className="svx-mx-spec">
          {item.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>

        {item.kind === 'garment' && gift && <p className="svx-mx-gift"><span aria-hidden="true">+</span>{gift.long}</p>}
        <p className="svx-mx-av"><i aria-hidden="true" className={closing.open ? '' : 'off'} />{closing.open ? availability : 'Pre-orders have closed.'}</p>
        <p className="svx-mx-cl">{closing.open
          ? <>Pre-orders close {preorders.closesLabel}{closing.known ? <> · <b>{daysLabel(closing.days)}</b></> : null}{preorders.count >= preorders.showFrom ? <> · {preorders.count} pre-ordered so far</> : null}</>
          : <>Closed {preorders.closesLabel}. Email us to hear when it's back.</>}</p>
        <button className="svx-mx-buy" onClick={buy}>
          {closing.open ? `Pre-order — ${money(item.price, currency)}` : 'Email the studio'}
          <span aria-hidden="true">→</span>
        </button>
        <p className="svx-mx-note">{closing.open ? note : ''}{item.buyUrl && closing.open ? '' : ` This opens an email to the studio (${CONTACT_EMAIL}); we reply with payment and delivery details.`}</p>
      </div>
    </div>
  )
}

// one image at rest; on rollover (or keyboard focus) it steps through the other views
function Tile({ it, n, currency, gift, open, onOpen }) {
  const [at, setAt] = useState(0)
  const timer = useRef(null)
  const count = it.images.length
  const stop = () => { clearInterval(timer.current); timer.current = null; setAt(0) }
  const start = () => {
    if (count < 2 || timer.current) return
    setAt(1)
    if (count > 2) timer.current = setInterval(() => setAt((i) => (i + 1) % count || 1), reduced() ? 2400 : 1300)
    else timer.current = -1
  }
  useEffect(() => () => clearInterval(timer.current), [])
  const im = it.images[at]
  return (
    <button className="svx-mt" onClick={onOpen} onPointerEnter={(e) => e.pointerType === 'mouse' && start()} onPointerLeave={stop} onFocus={start} onBlur={stop}
      aria-haspopup="dialog" aria-label={`${it.name}, ${it.type}, ${money(it.price, currency)}, pre-order. View details`}>
      <div className="svx-mt-im">
        {count ? it.images.map((g, i) => (
          <img key={g.src} className={`${i === at ? 'on' : ''} ${g.fit === 'contain' ? 'fit' : ''}`} src={g.src} srcSet={g.srcSet || undefined} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 340px" alt="" loading="lazy" />
        )) : <Placeholder small />}
        <span className="svx-mt-tags"><span className="svx-mt-tag">{open ? 'Pre-order' : 'Closed'}</span>{open && it.kind === 'garment' && gift ? <span className="svx-mt-tag gift">+ {gift.short}</span> : null}</span>
        {count > 1 && <span className="svx-mt-dots" aria-hidden="true">{it.images.map((g, i) => <i key={i} className={i === at ? 'on' : ''} />)}</span>}
        {count > 1 && <span className="svx-mt-lab" aria-hidden="true">{im?.label}</span>}
        <span className="svx-mt-ov">View details →</span>
      </div>
      <div className="svx-mt-meta">
        <em>{String(n + 1).padStart(2, '0')}</em>
        <span><b>{it.name}</b><span>{it.type}</span></span>
        <b className="svx-mt-p">{money(it.price, currency)}</b>
      </div>
    </button>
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
  const pre = merch.preorders
  const closing = useClosing(pre.closes)

  return (
    <>
      <p className="svx-mav"><i aria-hidden="true" className={closing.open ? '' : 'off'} />{closing.open ? merch.availability : `Pre-orders closed ${pre.closesLabel}.`}</p>
      <div className="svx-mst">
        <div><b>{closing.open ? (closing.known ? daysLabel(closing.days) : '—') : 'Closed'}</b><span>{closing.open ? `Pre-orders close ${pre.closesLabel}` : `Pre-orders closed ${pre.closesLabel}`}</span></div>
        {pre.count >= pre.showFrom
          ? <div><b>{pre.count}</b><span>Pre-ordered so far</span></div>
          : <div><b>Spring 27</b><span>Ships from Amsterdam</span></div>}
        {merch.gift ? <div><b>+ Stickers</b><span>{merch.gift.short} with every garment</span></div> : null}
      </div>
      <div className="svx-mg">
        {items.map((it, n) => <Tile key={it.id} it={it} n={n} currency={merch.currency} gift={merch.gift} open={closing.open} onOpen={(e) => show(it.id, e.currentTarget)} />)}
      </div>

      {mounted && createPortal(
        <div className={`svx-mx ${item ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label={item ? `${item.name} — details` : 'Merch'} data-sv-modal={item ? 'open' : undefined} onClick={close}>
          {item && <Detail key={item.id} item={item} currency={merch.currency} note={merch.note} availability={merch.availability} preorders={pre} gift={merch.gift} closing={closing} onClose={close} />}
        </div>,
        document.body
      )}
    </>
  )
}

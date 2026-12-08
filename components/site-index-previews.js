// Animated cabinet screens for the arcade on /index (components/site-index-arcade.jsx).
// Ported from the Studio Veritas Arcade test build, so the previews match the games.
// startPreviews({ shoot, drive, jump }) takes three 160x120 canvases and returns a stop function.

export function startPreviews(canvases) {
  let t = 0
  const G = (v) => `rgb(${v},${v},${v})`;
  const PAL = { X: 230, x: 160, o: 90, '#': 22 };
  function sprite(g, rows, x0, y0, s, flip) {
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const v = PAL[r[flip ? r.length - 1 - x : x]]; if (v !== undefined) { g.fillStyle = G(v); g.fillRect(x0 + x * s, y0 + y * s, s, s); } } });
  }
  const SHIP = ['......X......', '.....XXX.....', '.....XXX.....', '....XXXXX....', '....XoooX....', '...XoX#XoX...', '...XXoooXX...', '..XXXXXXXXX..', '.XXXXXXXXXXX.', 'XX..x...x..XX'];
  const JUNK = ['...XXXXX...', '.XXXXXXXXX.', 'XXo.XXX.oXX', 'XXXXXXXXXXX', '..X.X.X.X..', '.X.......X.'];
  const DINO = ['..........XXXXXX..', '.........XXXXXXXX.', '.........XX#XXXXXX', '.........XXXXXXXXX', '.........XXXXXo...', '.........XXXXXXX..', 'o.......XXXXX.....', 'Xo.....XXXXXX.....', 'XXo...XXXXXXXXo...', 'XXX..XXXxxXXX.o...', '.XXXXXXXxxXXX.....', '..XXXXXXxxXX......', '...XXXXXXXXX......', '....XXXXXXX.......'];
  const LEGS = [['.....XX...XX......', '....XX.....XX.....', '....XXX.....XXX...'], ['......XXXX........', '......XX.XX.......', '......XXX.XXX.....']];
  const stars = Array.from({ length: 40 }, () => [Math.random() * 160, Math.random() * 120, Math.random()]);
  function draw0(g) {
    g.fillStyle = G(8); g.fillRect(0, 0, 160, 120);
    for (const s of stars) { s[1] = (s[1] + s[2] * 0.6) % 120; g.fillStyle = G(60 + s[2] * 150); g.fillRect(s[0] | 0, s[1] | 0, 1, 1); }
    for (let i = 0; i < 4; i++) sprite(g, JUNK, 22 + i * 32 + Math.round(Math.sin(t / 30) * 6), 22 + (i % 2) * 12, 2);
    const x = 80 + Math.sin(t / 40) * 40;
    sprite(g, SHIP, Math.round(x - 13), 90, 2);
    g.fillStyle = G(255); g.fillRect(Math.round(x) - 1, 80 - ((t * 3) % 60), 2, 6);
  }
  function draw1(g) {
    const grd = g.createLinearGradient(0, 0, 0, 60); grd.addColorStop(0, G(40)); grd.addColorStop(1, G(175)); g.fillStyle = grd; g.fillRect(0, 0, 160, 60);
    for (let y = -16; y < 16; y++) { if (y > 0 && (y % 5) < 2) continue; const h = Math.sqrt(256 - y * y); g.fillStyle = G(245 - (y + 16) * 2); g.fillRect(80 - h, 50 + y, h * 2, 1); }
    g.fillStyle = G(120); g.fillRect(0, 60, 160, 60);
    const curve = Math.sin(t / 60) * 30;
    for (let y = 60; y < 120; y++) {
      const k = (y - 60) / 60, w = 6 + k * 70, cx = 80 + curve * (1 - k) * (1 - k);
      const stripe = Math.floor((1 / (k + 0.05)) * 6 + t * 0.6) % 2;
      g.fillStyle = G(stripe ? 230 : 40); g.fillRect(cx - w - w / 7, y, w / 7, 1); g.fillRect(cx + w, y, w / 7, 1);
      g.fillStyle = G(stripe ? 92 : 84); g.fillRect(cx - w, y, w * 2, 1);
      if (stripe) { g.fillStyle = G(210); g.fillRect(cx - w / 3 - 0.5, y, 1 + k, 1); g.fillRect(cx + w / 3 - 0.5, y, 1 + k, 1); }
    }
    const R = (x, y, w, h, v) => { g.fillStyle = G(v); g.fillRect(56 + x, 92 + y, w, h); };
    R(2, 23, 44, 3, 10); R(4, 15, 8, 10, 28); R(36, 15, 8, 10, 28); R(3, 11, 42, 10, 205); R(5, 12, 9, 3, 170); R(34, 12, 9, 3, 170);
    R(3, 19, 42, 2, 120); R(19, 14, 10, 5, 235); R(7, 7, 34, 4, 165); R(11, 2, 26, 5, 215); R(12, 3, 24, 4, 78); R(14, 0, 6, 6, 40); R(29, 3, 5, 4, 55);
  }
  function draw2(g) {
    const grd = g.createLinearGradient(0, 0, 0, 120); grd.addColorStop(0, G(4)); grd.addColorStop(1, G(30)); g.fillStyle = grd; g.fillRect(0, 0, 160, 120);
    for (const s of stars) { g.fillStyle = G(50 + s[2] * 120); g.fillRect(s[0] | 0, (s[1] * 0.7) | 0, 1, 1); }
    g.fillStyle = G(30); for (let i = 0; i < 3; i++) { const cx = ((i * 70 - t * 0.2) % 210 + 210) % 210 - 25; g.beginPath(); g.moveTo(cx - 40, 92); g.lineTo(cx - 4, 40); g.lineTo(cx + 4, 40); g.lineTo(cx + 40, 92); g.fill(); }
    const off = (t * 1.2) % 10;
    g.fillStyle = G(40); g.fillRect(0, 92, 160, 28); g.fillStyle = G(232); g.fillRect(0, 92, 160, 3);
    g.fillStyle = G(31); for (let x = -off; x < 160; x += 10) g.fillRect(x, 100, 5, 5);
    for (let i = 0; i < 5; i++) { const bx = ((i * 38 - t * 1.2) % 190 + 190) % 190 - 10, by = 74 - Math.round(Math.sin(i) * 6); g.fillStyle = G(22); g.beginPath(); g.arc(bx, by, 4, 0, 7); g.fill(); g.fillStyle = G(215); g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill(); }
    const jump = Math.max(0, Math.sin(t / 22)) ** 2 * 18;
    sprite(g, [...DINO, ...LEGS[Math.floor(t / 6) % 2]], 40, Math.round(92 - 34 - jump), 2, false);
  }

  const map = [['shoot', draw0], ['drive', draw1], ['jump', draw2]]
    .filter(([k]) => canvases[k])
    .map(([k, fn]) => { const g = canvases[k].getContext('2d'); g.imageSmoothingEnabled = false; return [g, fn] })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0, visible = true
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
  io.observe(Object.values(canvases)[0].closest('section') || Object.values(canvases)[0])
  const loop = () => { if (visible) { t++; map.forEach(([g, fn]) => fn(g)) } if (!reduce) raf = requestAnimationFrame(loop) }
  loop()
  return () => { cancelAnimationFrame(raf); io.disconnect() }
}

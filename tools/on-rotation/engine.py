# Studio Veritas sound engine: every sound made from scratch (no samples, no recordings).
import numpy as np
from scipy.signal import lfilter, butter, fftconvolve, sosfilt

SR = 44100
rng = np.random.default_rng(2026)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def sec(n):
    return int(n * SR)


# ── filters ──
def lp(x, fc, order=2):
    sos = butter(order, min(fc, SR / 2 - 100) / (SR / 2), 'low', output='sos'); return sosfilt(sos, x)


def hp(x, fc, order=2):
    sos = butter(order, fc / (SR / 2), 'high', output='sos'); return sosfilt(sos, x)


def bp(x, lo, hi, order=2):
    sos = butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'); return sosfilt(sos, x)


def sweep_lp(x, f0, f1, curve=2.0):
    """Lowpass that opens from f0 to f1 over the length of x (block-wise one-pole, vectorised per block)."""
    out = np.empty_like(x)
    n = len(x); B = 512
    y = 0.0
    for i in range(0, n, B):
        k = (i / max(1, n)) ** curve
        fc = f0 * (f1 / f0) ** k
        a = np.exp(-2 * np.pi * fc / SR)
        seg, zi = lfilter([1 - a], [1, -a], x[i:i + B], zi=[y * a])
        out[i:i + B] = seg; y = seg[-1]
    return out


# ── envelopes ──
def adsr(n, a=0.01, d=0.1, s=0.7, r=0.2):
    a_, d_, r_ = sec(a), sec(d), sec(r)
    s_ = max(0, n - a_ - d_ - r_)
    e = np.concatenate([np.linspace(0, 1, max(a_, 1)), np.linspace(1, s, max(d_, 1)), np.full(s_, s), np.linspace(s, 0, max(r_, 1))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))


def expdec(n, t):
    return np.exp(-np.arange(n) / SR / t)


# ── sources ──
def saw(f, n, phase=None):
    ph = (np.arange(n) * f / SR + (rng.random() if phase is None else phase)) % 1.0
    return 2 * ph - 1


def supersaw(f, n, voices=5, detune=0.012):
    return sum(saw(f * (1 + detune * (v - (voices - 1) / 2) / ((voices - 1) / 2 or 1)), n) for v in range(voices)) / voices


def tri(f, n):
    ph = (np.arange(n) * f / SR + rng.random()) % 1.0
    return 2 * np.abs(2 * ph - 1) - 1


def sine(f, n, phase=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + phase)


def pluck(f, n, bright=0.5, decay=0.996, body=True):
    """Karplus-Strong plucked string: harp / zither-like."""
    N = max(2, int(SR / f))
    burst = rng.uniform(-1, 1, N)
    burst = lp(burst, 1500 + 7000 * bright, 1)
    x = np.zeros(n); x[:N] = burst
    a = np.zeros(N + 2); a[0] = 1; a[N] = -decay * 0.5; a[N + 1] = -decay * 0.5
    y = lfilter([1.0], a, x)
    if body:
        y = y + 0.25 * bp(y, 180, 900)
    # the averaging filter adds half a sample of delay: retune exactly by resampling
    f_actual = SR / (N + 0.5)
    ratio = f / f_actual
    idx = np.arange(n) * ratio
    y = np.interp(idx, np.arange(len(y)), y, right=0.0)
    y *= adsr(n, 0.001, 0.05, 1.0, 0.08)
    return y / (np.max(np.abs(y)) + 1e-9)


def ep(f, n):
    """Soft electric-piano/bell tone (FM)."""
    t = np.arange(n) / SR
    mod = np.sin(2 * np.pi * f * 2 * t) * 1.2 * np.exp(-t * 3)
    return np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 1.4)


def string_pad(chord, n, attack=1.2, release=1.0, fc=2400):
    p = sum(supersaw(hz(m), n, 5, 0.008) for m in chord) / len(chord)
    vib = 1 + 0.003 * np.sin(2 * np.pi * 5.2 * np.arange(n) / SR)
    p = lp(p * vib, fc, 2)
    return p * adsr(n, attack, 0.3, 0.85, release)


def warm_pad(chord, n, fc=1400, attack=0.8):
    p = sum(supersaw(hz(m), n, 3, 0.006) + 0.5 * tri(hz(m + 12), n) for m in chord) / len(chord)
    return lp(p, fc, 2) * adsr(n, attack, 0.5, 0.8, 1.2)


def bass(f, n, drive=1.5, fc=380):
    b = sine(f, n) + 0.35 * sine(2 * f, n) + 0.25 * lp(saw(f, n), fc)
    return np.tanh(b * drive) * adsr(n, 0.004, 0.1, 0.85, 0.06)


# ── drums ──
def kick(n=None, tone=48, punch=1.0):
    n = n or sec(0.55)
    t = np.arange(n) / SR
    f = tone + 120 * np.exp(-t * 32)
    k = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5)
    click = hp(rng.standard_normal(n), 3000) * np.exp(-t * 300) * 0.15 * punch
    return np.tanh((k + click) * 1.4)


def snare(n=None, tone=185, snap=0.7):
    n = n or sec(0.35)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * tone * t) * np.exp(-t * 22)
    noise = bp(rng.standard_normal(n), 1500, 9000) * np.exp(-t * 16) * snap
    return (body * 0.6 + noise) * 0.8


def rim(n=None):
    n = n or sec(0.08)
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 1800, 4500) * np.exp(-t * 90) + np.sin(2 * np.pi * 820 * t) * np.exp(-t * 70) * 0.5


def hat(n=None, open_=False):
    n = n or sec(0.35 if open_ else 0.07)
    t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 8000) * np.exp(-t * (9 if open_ else 55))


def shaker(n=None):
    n = n or sec(0.12)
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 4000, 11000) * np.minimum(t / 0.02, 1) * np.exp(-t * 30)


# ── textures ──
def crackle(n, density=6, level=0.12):
    x = np.zeros(n)
    k = rng.poisson(density * n / SR)
    idx = rng.integers(0, n, k)
    x[idx] = rng.uniform(-1, 1, k) * rng.exponential(1, k)
    x = hp(lp(x, 6000), 500)
    hiss = hp(lp(rng.standard_normal(n), 9000), 2500) * 0.06
    return (x + hiss) * level


def tape_wow(st, depth_ms=1.6, rate=0.45, flutter_ms=0.12, frate=6.5):
    n = st.shape[0]
    t = np.arange(n) / SR
    off = depth_ms / 1000 * np.sin(2 * np.pi * rate * t) + flutter_ms / 1000 * np.sin(2 * np.pi * frate * t)
    src = np.clip((t + off) * SR, 0, n - 1)
    return np.stack([np.interp(src, np.arange(n), st[:, c]) for c in range(2)], 1)


_IR = {}
def reverb_ir(seconds=2.4, damp=0.55):
    key = (seconds, damp)
    if key not in _IR:
        n = sec(seconds)
        t = np.arange(n) / SR
        irs = []
        for c in range(2):
            r = np.random.default_rng(10 + c).standard_normal(n) * np.exp(-t * 6.9 / seconds)  # RT60 = seconds
            r = lp(r, 6500 * damp + 1500)
            r[: sec(0.012)] = 0  # pre-delay
            irs.append(r / np.sqrt(np.sum(r ** 2)))
        _IR[key] = irs
    return _IR[key]


class Song:
    def __init__(self, seconds, bpm):
        self.n = sec(seconds) + sec(3)
        self.len = sec(seconds)
        self.bpm = bpm
        self.beat = 60.0 / bpm if bpm else 1.0
        self.dry = np.zeros((self.n, 2))
        self.verb = np.zeros((self.n, 2))
        self.delay = np.zeros((self.n, 2))
        self.side = np.ones(self.n)  # sidechain gain
        self.tilt_low, self.tilt_mid, self.tilt_top = 0.62, 0.8, 1.3

    def add(self, x, at, gain=1.0, pan=0.0, rev=0.0, dly=0.0):
        i = sec(at)
        if i >= self.n or i < 0:
            return
        j = min(self.n, i + len(x)); x = x[: j - i] * gain
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        st = np.stack([x * l, x * r], 1)
        self.dry[i:j] += st
        if rev: self.verb[i:j] += st * rev
        if dly: self.delay[i:j] += st * dly

    def duck(self, at, depth=0.55, rel=0.22):
        i = sec(at); n = sec(rel)
        j = min(self.n, i + n)
        curve = 1 - depth * (1 - np.linspace(0, 1, j - i)) ** 2
        self.side[i:j] = np.minimum(self.side[i:j], curve)

    def b(self, beats):  # beats -> seconds
        return beats * self.beat

    def render(self, rev_s=2.4, wow=True, crackle_level=0.0, fade_in=0.8, fade_out=3.0, delay_beats=0.75, delay_fb=0.38):
        # stereo ping-pong delay
        d = sec(self.b(delay_beats))
        dl = np.zeros_like(self.delay)
        src = lp(self.delay[:, 0] + self.delay[:, 1], 4000) * 0.5
        tap = src.copy()
        for k in range(1, 6):
            sh = d * k
            if sh >= self.n: break
            g = delay_fb ** (k - 1)
            ch = k % 2
            dl[sh:, ch] += tap[: self.n - sh] * g
        mix = self.dry * self.side[:, None] + dl * 0.5
        ir = reverb_ir(rev_s)
        wet = np.stack([fftconvolve(self.verb[:, c] + dl[:, c] * 0.4, ir[c])[: self.n] for c in range(2)], 1)
        mix = mix + wet * 0.9
        if crackle_level:
            cr = crackle(self.n, level=crackle_level)
            mix += np.stack([cr, np.roll(cr, 37)], 1)
        if wow:
            mix = tape_wow(mix)
        mix = np.stack([hp(mix[:, c], 30) for c in range(2)], 1)
        # tilt the balance for laptop and phone speakers: tame the sub, add presence and air
        low = np.stack([lp(mix[:, c], 110) for c in range(2)], 1)
        mid = np.stack([bp(mix[:, c], 1800, 5000) for c in range(2)], 1)
        top = np.stack([hp(mix[:, c], 5000) for c in range(2)], 1)
        mix = mix - self.tilt_low * low + self.tilt_mid * mid + self.tilt_top * top
        mix = mix[: self.len]
        fi, fo = sec(fade_in), sec(fade_out)
        env = np.ones(self.len)
        if fi: env[:fi] = np.linspace(0, 1, fi) ** 2
        env[-fo:] *= np.linspace(1, 0, fo) ** 1.5
        mix *= env[:, None]
        mix = mix / (np.max(np.abs(mix)) + 1e-9)
        mix = np.tanh(mix * 1.25) / np.tanh(1.25)  # gentle glue
        return mix


def true_peak_limit(st, ceiling_db=-1.5, look_ms=2.0, release_ms=80.0):
    """Look-ahead limiter on a 4x oversampled signal, so peaks between samples are caught too."""
    from scipy.signal import resample_poly
    from scipy.ndimage import maximum_filter1d
    up = np.stack([resample_poly(st[:, c], 4, 1) for c in range(2)], 1)
    thr = 10 ** (ceiling_db / 20)
    pk = np.max(np.abs(up), 1)
    la = max(1, int(look_ms / 1000 * SR * 4))
    pk = maximum_filter1d(pk, size=2 * la + 1)
    g = np.minimum(1.0, thr / (pk + 1e-12))
    a = np.exp(-1.0 / (release_ms / 1000 * SR * 4))
    # instant attack (the look-ahead already widened the peak), smooth release
    from scipy.signal import lfilter as _lf
    g_rel = _lf([1 - a], [1, -a], g)
    g = np.minimum(g, g_rel)
    out = up * g[:, None]
    return np.stack([resample_poly(out[:, c], 1, 4) for c in range(2)], 1)

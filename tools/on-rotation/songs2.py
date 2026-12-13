# ON ROTATION v2: five 90-second stories. Mood after Bonobo, Bicep and The Blaze; every note and sound new.
import sys, os
import numpy as np
from engine import *
import songs as _s  # reuses save() (−14 LUFS, true-peak safe)

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
_s.OUT = OUT
only = sys.argv[2:]


def place_drums(s, t0, pat, kit, swing=0.0, gain=1.0, duck=True):
    """pat: {'k': [beats], 's': [...], 'h': [...], ...}; kit maps keys to (fn, gain, pan, rev)."""
    for key, beats in pat.items():
        fn, g, pan, rev = kit[key]
        for b in beats:
            sw = swing if (round(b * 4) % 2) else 0.0
            s.add(fn(), t0 + s.b(b + sw), g * gain * (1 + rng.uniform(-0.08, 0.05)), pan, rev)
            if key == 'k' and duck: s.duck(t0 + s.b(b), 0.5, 0.2)


def melody(s, t0, notes, voice, gain, pan=0.0, rev=0.3, dly=0.0, transpose=0):
    for (b, l, m) in notes:
        x = voice(hz(m + transpose), sec(s.b(l) + 0.15))
        s.add(x, t0 + s.b(b), gain, pan, rev, dly)


def chords_with(s, t0, beats, fn, gain, rev=0.3, dly=0.0, pan=0.0):
    for (b, l, ch) in beats:
        s.add(fn(ch, sec(s.b(l) + 0.3)), t0 + s.b(b), gain, pan, rev, dly)


KIT = lambda: {
    'k': (lambda: kick(tone=48, punch=0.9), 0.9, 0, 0),
    's': (lambda: snare(tone=190, snap=0.85), 0.5, 0.02, 0.2),
    'c': (lambda: clap(), 0.5, -0.05, 0.25),
    'r': (lambda: rim(), 0.22, 0.15, 0.2),
    'h': (lambda: hat(), 0.16, 0.3, 0.05),
    'o': (lambda: hat(open_=True), 0.1, -0.3, 0.15),
    'sh': (lambda: shaker(), 0.1, -0.35, 0.05),
    'g': (lambda: snare(tone=210, snap=0.4), 0.13, 0.1, 0.1),  # ghost
    'cg': (lambda: conga(210), 0.3, 0.45, 0.2),
    'cl': (lambda: conga(150), 0.32, -0.4, 0.2),
}

TWO_STEP = {'k': [0, 1.75, 2.5], 's': [1, 3], 'g': [2.25, 3.75], 'h': [0.5, 1.5, 2, 2.75, 3.5], 'sh': [i * 0.25 for i in range(16)]}
BREAK = {'k': [0, 0.75, 2.5, 2.75], 's': [1, 3], 'g': [1.75, 3.25, 3.75], 'h': [i * 0.5 for i in range(8)], 'o': [3.5]}
HOUSE = {'k': [0, 1, 2, 3], 'c': [1, 3], 'h': [0.5, 1.5, 2.5, 3.5], 'sh': [i * 0.25 for i in range(16)]}


# ─────────────────────────────────────────────────────────────────────────────
# 01 FIRST LIGHT · D major · 112 bpm · low and soothing, lifting to a warm peak
#    lead: house piano + a low wordless voice. Story: dawn → the day starts moving → warm peak → settles.
def first_light():
    s = Song(91, 112); s.tilt_low = 0.6
    bar = s.b(4)
    prog = [[50, 57, 62, 64, 66], [47, 54, 57, 62], [43, 50, 54, 59, 62], [45, 52, 55, 57, 61]]  # D(add9) Bm7 Gmaj7 A7sus
    voice = [(0, 1.5, 57), (1.5, 0.5, 59), (2, 2, 61), (4, 1, 62), (5, 0.5, 61), (5.5, 0.5, 59), (6, 2, 57),
             (8, 1.5, 55), (9.5, 0.5, 57), (10, 1.5, 59), (11.5, 0.5, 62), (12, 3, 61), (15, 1, 57)]
    piano_rhythm = [(0, 1.5), (1.5, 1), (2.75, 1.25)]
    for i in range(42):
        t0 = i * bar; ch = prog[i % 4]
        sec_ = 'dawn' if i < 8 else 'move' if i < 16 else 'build' if i < 24 else 'peak' if i < 34 else 'settle'
        vowel = 'u' if sec_ in ('dawn', 'settle') else 'o' if sec_ != 'peak' else 'a'
        s.add(choir([m + 12 for m in ch[:4]], sec(bar + 1.2), vowel, attack=1.2, bright=0.5 + 0.5 * (sec_ == 'peak')), t0, 0.32 if sec_ != 'dawn' else 0.22, 0, rev=0.6)
        # piano: sparse at dawn, rhythmic later
        if sec_ == 'dawn':
            if i % 2 == 0: s.add(piano([m + 12 for m in ch[1:4]], sec(bar * 2), 0.7, 0.6), t0, 0.5, 0.1, rev=0.5, dly=0.35)
        else:
            for (b, l) in piano_rhythm:
                s.add(piano([m + 12 for m in ch[1:5]], sec(s.b(l) + 0.4), 0.85, 0.8), t0 + s.b(b), 0.5, 0.15, rev=0.35, dly=0.2)
        # the voice: enters bar 4, every 4 bars, an answer phrase in the peak
        if i >= 4 and i % 4 == 0 and sec_ != 'build':
            notes = voice if sec_ != 'peak' else [(b, l, m + 12) for (b, l, m) in voice]
            s.add(voice_line(notes, s.beat, sec(bar * 4 + 1), vowel, -12 if sec_ != 'peak' else -12), t0, 0.5, -0.1, rev=0.45, dly=0.35)
        # rhythm section
        if sec_ in ('move', 'build', 'peak'):
            pat = dict(TWO_STEP)
            if sec_ == 'move': pat = {k: v for k, v in pat.items() if k in ('k', 'r', 'sh', 'g')}; pat['r'] = [1, 3]
            if sec_ == 'peak': pat['c'] = [1, 3]; pat['o'] = [3.5]
            place_drums(s, t0, pat, KIT(), swing=0.06, gain=0.85 if sec_ == 'move' else 1.0)
            root = ch[0] - 12
            for (b, l, iv) in [(0, 1.5, 0), (1.75, 0.5, 0), (2.5, 1.25, 7 if i % 2 else 5)]:
                s.add(sub(hz(root + iv - 12), sec(s.b(l))), t0 + s.b(b), 0.55)
        # build: a rising arp that opens up
        if sec_ in ('build', 'peak'):
            k = (i - 16) / 18
            pat = [0, 2, 3, 1, 3, 2]
            for e in range(16):
                m = ch[pat[e % 6] % len(ch)] + 24
                s.add(arp_synth(hz(m), sec(s.b(0.3)), 900 + 3200 * min(1, k), 3.5, 0.09), t0 + s.b(e * 0.25), 0.13, 0.35 if e % 2 else -0.35, rev=0.3, dly=0.25)
        if i == 23: s.add(riser(sec(bar)), t0, 0.35, 0, rev=0.3)
        if i == 24: s.add(bend_cymbal(), t0, 0.6, 0.2, rev=0.4)
    return s.render(rev_s=2.8, crackle_level=0.07, fade_in=1.5, fade_out=5.0, delay_beats=0.75, delay_fb=0.42)


# ─────────────────────────────────────────────────────────────────────────────
# 02 SIGNAL · F minor · 128 bpm · high energy, playful
#    lead: a twisting resonant arp in groups of three over a broken beat. Story: a signal locks on → breakdown → drop.
def signal():
    s = Song(90, 128); s.tilt_low = 0.7
    bar = s.b(4)
    prog = [[53, 60, 63, 67], [49, 56, 60, 63], [51, 58, 62, 65], [48, 55, 58, 63]]  # Fm(add9) Db Eb Cm7(11)
    hook = [(0, 0.5, 72), (0.75, 0.25, 75), (1, 0.5, 77), (1.5, 0.5, 75), (2.5, 0.25, 72), (2.75, 0.75, 70), (3.5, 0.5, 68)]
    answer = [(0, 0.5, 68), (0.5, 0.5, 70), (1, 1, 72), (2.5, 0.5, 75), (3, 1, 79)]
    for i in range(48):
        t0 = i * bar; ch = prog[(i // 2) % 4]
        part = 'lock' if i < 4 else 'groove' if i < 12 else 'hook' if i < 20 else 'break' if i < 24 else 'drop' if i < 40 else 'out'
        # the arp: 3-note cells across 16ths (3 against 4), cutoff wanders like a dial being tuned
        cell = [0, 2, 3] if (i // 4) % 2 == 0 else [3, 1, 2]
        open_ = {'lock': 0.15, 'groove': 0.35, 'hook': 0.5, 'break': 0.25, 'drop': 0.85, 'out': 0.3}[part]
        for e in range(16):
            m = ch[cell[e % 3] % len(ch)] + 12 + (12 if (e % 6) == 5 and part == 'drop' else 0)
            wob = 0.5 + 0.5 * np.sin((i * 16 + e) / 11.0)
            s.add(arp_synth(hz(m), sec(s.b(0.27)), 500 + 4200 * open_ * (0.6 + 0.4 * wob), 5.0, 0.07, 'pulse' if e % 3 == 1 else 'saw'),
                  t0 + s.b(e * 0.25), 0.2, 0.3 * np.sin(e), rev=0.2, dly=0.18)
        if part in ('groove', 'hook', 'drop'):
            pat = dict(BREAK)
            if part == 'drop': pat['c'] = [1, 3]; pat['sh'] = [x * 0.25 for x in range(16)]
            place_drums(s, t0, pat, KIT(), swing=0.04)
            # reese bass on the off-beats
            r = ch[0] - 24
            for (b, l) in [(0, 0.75), (1.5, 0.5), (2.5, 0.75), (3.5, 0.4)]:
                s.add(reese(hz(r), sec(s.b(l))), t0 + s.b(b), 0.42)
                s.add(sub(hz(r - 12), sec(s.b(l))), t0 + s.b(b), 0.35)
        if part in ('hook', 'drop'):
            # call and response: a pitched lead plays the hook, choral stabs answer
            phr = hook if i % 2 == 0 else answer
            melody(s, t0, phr, lambda f, n: supersaw_lead(f, n, 3200 if part == 'hook' else 6000, 0.01), 0.17, 0.1, rev=0.25, dly=0.3)
            for b in ([1.5, 3.5] if i % 2 else [0.75, 2.75]):
                s.add(choir(ch, sec(s.b(0.5) + 0.2), 'a', 0.01, 0.15, 1.0), t0 + s.b(b), 0.3, -0.2, rev=0.3)
        if part == 'break':
            s.add(choir([m + 12 for m in ch], sec(bar + 1), 'o', 0.8, 1.0, 0.6), t0, 0.4, 0, rev=0.6)
            if i == 23: s.add(riser(sec(bar)), t0, 0.45)
        if part == 'lock' and i % 2 == 0: s.add(bend_cymbal(down=False), t0, 0.45, 0.3, rev=0.4)
        if i == 24: s.add(impact(), t0, 0.5); s.add(bend_cymbal(), t0, 0.6, -0.2, rev=0.4)
        if part == 'out' and i < 44:
            place_drums(s, t0, {'k': [0, 2.5], 'h': [x * 0.5 for x in range(8)]}, KIT(), 0.04, 0.8)
    return s.render(rev_s=2.0, crackle_level=0.03, wow=False, fade_in=0.3, fade_out=4.0, delay_beats=0.75, delay_fb=0.35)


# ─────────────────────────────────────────────────────────────────────────────
# 03 THE LONG WAY · A minor · 122 bpm · warm, emotional piano house that builds and releases
#    lead: a syncopated house-piano riff + a low, mournful wordless voice with dub echoes.
def the_long_way():
    s = Song(91, 122); s.tilt_low = 0.62
    bar = s.b(4)
    prog = [[57, 64, 67, 71], [53, 60, 64, 67], [48, 55, 59, 64], [55, 59, 62, 64]]  # Am(add9)… Fmaj7 Cmaj7 G6
    riff = [(0, 0.5), (0.75, 0.5), (1.5, 0.75), (2.5, 0.5), (3.25, 0.5)]
    voice = [(0, 2, 64), (2, 1, 62), (3, 1, 60), (4, 2.5, 62), (6.5, 0.5, 60), (7, 1, 57),
             (8, 1.5, 60), (9.5, 0.5, 62), (10, 2, 64), (12, 1, 67), (13, 1, 64), (14, 2, 62)]
    for i in range(46):
        t0 = i * bar; ch = prog[i % 4]
        part = 'riff' if i < 8 else 'groove' if i < 16 else 'voice' if i < 24 else 'break' if i < 28 else 'lift' if i == 28 else 'drop' if i < 40 else 'out'
        # the piano riff, filtered thin at the start and in the break
        bright = {'riff': 0.4, 'break': 0.5}.get(part, 1.0)
        for (b, l) in riff:
            s.add(piano([m + 12 for m in ch], sec(s.b(l) + 0.35), 0.9, bright), t0 + s.b(b), 0.55 if part != 'riff' else 0.45, 0.1, rev=0.3, dly=0.3)
        if part in ('riff',):
            for b in (0.5, 1.75, 3.0): s.add(conga(230 if b != 1.75 else 170), t0 + s.b(b), 0.25, 0.4, rev=0.25)
        if part in ('groove', 'voice', 'drop'):
            pat = dict(HOUSE); pat['cg'] = [0.5, 2.75]; pat['cl'] = [1.75, 3.25]
            if part == 'drop': pat['o'] = [0.5, 1.5, 2.5, 3.5]
            place_drums(s, t0, pat, KIT(), swing=0.03)
            r = ch[0] - 24
            for (b, l, iv) in [(0, 0.5, 0), (0.75, 0.25, 12), (1.5, 0.5, 0), (2.5, 0.5, 7), (3.25, 0.5, 12)]:
                s.add(bass(hz(r + iv), sec(s.b(l)), 1.6, 450), t0 + s.b(b), 0.5)
        if part in ('voice', 'break', 'drop') and i % 4 == 0:
            s.add(voice_line(voice, s.beat, sec(bar * 4 + 1.5), 'o', -12, glide=0.09), t0, 0.55, -0.1, rev=0.5, dly=0.45)
        if part in ('break', 'drop'):
            s.add(choir([m for m in ch], sec(bar + 1), 'u' if part == 'break' else 'o', 0.6, 0.8, 0.5), t0, 0.26, 0, rev=0.5)
        if part == 'lift':
            for e in range(16): s.add(snare(tone=200, snap=0.6), t0 + s.b(e * 0.25), 0.1 + 0.3 * e / 16, 0, rev=0.2)
            s.add(riser(sec(bar)), t0, 0.4)
        if i == 29: s.add(impact(), t0, 0.45); s.add(bend_cymbal(), t0, 0.5, 0.2, rev=0.4)
        if part == 'out' and i < 44:
            place_drums(s, t0, {'k': [0, 1, 2, 3], 'sh': [x * 0.25 for x in range(16)]}, KIT(), 0.03, 0.7)
    return s.render(rev_s=2.6, crackle_level=0.04, fade_in=0.4, fade_out=4.5, delay_beats=0.75, delay_fb=0.5)


# ─────────────────────────────────────────────────────────────────────────────
# 04 TRUTH SERUM · E minor · 132 bpm · the peak: euphoric, bright, a hook you can sing
#    lead: a big detuned-saw hook + organ stabs; two drops, a playful bell breakdown between them.
def truth_serum():
    s = Song(91, 132); s.tilt_low = 0.75
    bar = s.b(4)
    prog = [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]]  # Em C G D
    hook = [(0, 0.5, 76), (0.5, 0.5, 79), (1, 0.75, 83), (1.75, 0.25, 81), (2, 0.5, 79), (2.5, 0.5, 76), (3, 1, 74),
            (4, 0.5, 72), (4.5, 0.5, 76), (5, 0.75, 79), (5.75, 0.25, 78), (6, 1, 74), (7, 0.5, 76), (7.5, 0.5, 78)]
    for i in range(50):
        t0 = i * bar; ch = prog[i % 4]
        part = 'intro' if i < 4 else 'groove' if i < 12 else 'pre' if i < 16 else 'drop1' if i < 32 else 'bells' if i < 36 else 'drop2' if i < 46 else 'out'
        drums = part in ('intro', 'groove', 'drop1', 'drop2', 'out')
        if drums:
            pat = dict(HOUSE)
            if part == 'intro': pat = {'k': [0, 1, 2, 3], 'h': [0.5, 1.5, 2.5, 3.5]}
            if part in ('drop1', 'drop2'):
                pat['o'] = [0.5, 1.5, 2.5, 3.5]; pat['g'] = [1.75, 3.75]
                place_drums(s, t0, {'s': [0.75, 2.25]}, KIT(), 0.0, 0.5)   # breakbeat layer on top
            if part == 'out': pat = {'k': [0, 1, 2, 3], 'sh': [x * 0.25 for x in range(16)]}
            place_drums(s, t0, pat, KIT(), 0.0)
            r = ch[0] - 24
            for e in range(8):
                iv = [0, 12, 0, 7, 0, 12, 10, 7][e]
                s.add(bass(hz(r + iv), sec(s.b(0.45)), 2.0, 600), t0 + s.b(e * 0.5 + 0.0), 0.32 if e % 2 else 0.22)
        if part in ('groove', 'drop1', 'drop2'):
            for b in (0.5, 1.75, 2.5, 3.5):
                s.add(organ([m + 12 for m in ch], sec(s.b(0.4))), t0 + s.b(b), 0.42, 0.2 if b > 2 else -0.2, rev=0.25, dly=0.2)
        if part in ('intro', 'groove') and i % 2 == 0:
            melody(s, t0, hook, lambda f, n: supersaw_lead(f, n, 1200 + 1800 * (i / 12), 0.012), 0.12, 0, rev=0.3, dly=0.3)
        if part in ('drop1', 'drop2') and i % 2 == 0:
            tr = 12 if part == 'drop2' and (i // 2) % 2 else 0
            melody(s, t0, hook, lambda f, n: supersaw_lead(f, n, 7000, 0.02), 0.2, 0, rev=0.35, dly=0.3, transpose=tr)
            s.add(choir([m + 12 for m in ch], sec(bar * 2 + 0.5), 'a', 0.05, 0.4, 1.0), t0, 0.28, 0, rev=0.4)
        if part == 'pre':
            s.add(choir([m + 12 for m in ch], sec(bar + 0.6), 'o', 0.5, 0.4, 0.8), t0, 0.35, 0, rev=0.5)
            for e in range(4 * (i - 11)): s.add(snare(tone=200, snap=0.7), t0 + s.b(e * 4 / (4 * (i - 11))), 0.12 + 0.05 * (i - 12), 0, rev=0.2)
            if i == 15: s.add(riser(sec(bar)), t0, 0.5)
        if part == 'bells':  # the playful bit: the hook on mallets, half time, just choir under it
            melody(s, t0, [(b * 1, l, m) for (b, l, m) in hook[:7]] if i % 2 == 0 else [(b - 4, l, m) for (b, l, m) in hook[7:]], lambda f, n: bell(f, n, 1.0), 0.32, 0.2, rev=0.45, dly=0.4)
            s.add(choir([m + 12 for m in ch], sec(bar + 0.8), 'u', 0.6, 0.6, 0.5), t0, 0.3, 0, rev=0.6)
            if i == 35: s.add(riser(sec(bar)), t0, 0.5)
        if i in (16, 36): s.add(impact(), t0, 0.5); s.add(bend_cymbal(), t0, 0.55, 0.2, rev=0.4)
    return s.render(rev_s=1.9, crackle_level=0.0, wow=False, fade_in=0.2, fade_out=3.5, delay_beats=0.75, delay_fb=0.35)


# ─────────────────────────────────────────────────────────────────────────────
# 05 QUIET HOURS · Eb major · 84 bpm · low and soothing, a little playful
#    lead: a marimba tune over a purr of keys and choir; a soft shuffle for a while, then it lets go.
def quiet_hours():
    s = Song(92, 84); s.tilt_low = 0.55
    bar = s.b(4)
    prog = [[51, 58, 62, 65], [56, 60, 63, 67], [48, 55, 58, 62], [46, 53, 56, 60]]  # Ebmaj7 Abmaj7 Cm7 Bb7sus
    tune = [(0, 0.5, 75), (0.5, 0.5, 77), (1, 1, 79), (2.5, 0.5, 77), (3, 1, 74), (4, 0.5, 72), (4.75, 0.25, 74),
            (5, 1, 75), (6.5, 0.5, 72), (7, 1, 70)]
    for i in range(32):
        t0 = i * bar; ch = prog[i % 4]
        part = 'purr' if i < 8 else 'shuffle' if i < 20 else 'lets go' if i < 28 else 'gone'
        fade = 1.0 if i < 26 else max(0.0, (32 - i) / 6)
        s.add(ep(hz(ch[1]), sec(bar)) * 0.6 + ep(hz(ch[2]), sec(bar)) * 0.5 + ep(hz(ch[3]), sec(bar)) * 0.4, t0, 0.35 * fade, 0.1, rev=0.5)
        s.add(choir(ch, sec(bar + 1.5), 'u', 1.5, 1.4, 0.3), t0, 0.26 * fade, 0, rev=0.6)
        if part != 'gone' and i % 2 == 0 and i >= 2:
            notes = tune if (i // 2) % 2 == 0 else [(b, l, m - 3 if k % 3 == 2 else m) for k, (b, l, m) in enumerate(tune)]
            melody(s, t0, notes, lambda f, n: bell(f, n, 0.6), 0.3 * fade, 0.25, rev=0.5, dly=0.35)
        if part == 'shuffle':
            place_drums(s, t0, {'k': [0, 2.5], 'r': [1, 3], 'sh': [x * 0.25 for x in range(16)], 'g': [1.75, 3.75]}, KIT(), swing=0.1, gain=0.75)
            s.add(sub(hz(ch[0] - 24), sec(s.b(2.4))), t0, 0.45); s.add(sub(hz(ch[0] - 24 + 7), sec(s.b(1.2))), t0 + s.b(2.5), 0.35)
            if i in (11, 17):  # the low voice answers once or twice
                s.add(voice_line([(0, 1.5, 67), (1.5, 0.5, 65), (2, 2, 63)], s.beat, sec(bar + 1), 'u', -12), t0 + s.b(2), 0.35, -0.2, rev=0.6, dly=0.4)
    return s.render(rev_s=3.4, crackle_level=0.08, fade_in=2.0, fade_out=6.0, delay_beats=1.0, delay_fb=0.4)


SONGS = [('track-01', first_light), ('track-02', signal), ('track-03', the_long_way), ('track-04', truth_serum), ('track-05', quiet_hours)]
for i, (name, fn) in enumerate(SONGS, 1):
    if only and str(i) not in only: continue
    _s.save(name, fn())

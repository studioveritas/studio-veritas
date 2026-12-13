# Five original tracks for ON ROTATION. All melodies and chords written here; no samples.
import sys, os, subprocess
import numpy as np
from engine import *

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
os.makedirs(OUT, exist_ok=True)
only = sys.argv[2:]  # optional: render just these numbers


def _measure(path):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float([l for l in o.splitlines() if l.strip().startswith('I:')][-1].split()[1])
    P = float([l for l in o.splitlines() if l.strip().startswith('Peak:')][-1].split()[1])
    return I, P


def _wav(path, st):
    import wave
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def save(name, mix):
    """-14 LUFS, true peaks under -1 dB after encoding (checked, and tightened if needed)."""
    wav = f'/tmp/{name}.wav'; out = f'{OUT}/{name}.m4a'
    _wav(wav, mix * 0.5)
    I, _ = _measure(wav)
    g = 0.5 * 10 ** ((-14 - I) / 20)
    # Loudness first, at a fixed limiter ceiling; the ceiling only ever tightens. A final safety trim
    # guarantees true peaks under -1 dB even if the loop runs out.
    ceiling = -1.8
    for attempt in range(10):
        st = true_peak_limit(mix * g, ceiling)
        _wav(wav, st)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '192k',
                        '-movflags', '+faststart', out], check=True)
        I2, P2 = _measure(out)
        if P2 <= -1.0 and abs(I2 + 14) <= 0.3: break
        if P2 > -1.0: ceiling -= (P2 + 1.0) + 0.25
        g *= 10 ** ((-14 - I2) / 20)
    if P2 > -1.0:
        trim = 10 ** (-(P2 + 1.15) / 20)
        _wav(wav, st * trim)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '192k',
                        '-movflags', '+faststart', out], check=True)
        I2, P2 = _measure(out)
    print(f'{name} ok {round(len(mix) / SR, 1)}s  {I2} LUFS  true peak {P2} dB')


def arp(song, chord, start, beats, step, pattern, octave=12, gain=0.32, pan=0.2, rev=0.35, dly=0.0, bright=0.5, decay=0.996, ring=1.6):
    t = 0.0; k = 0
    while t < beats - 1e-6:
        m = chord[pattern[k % len(pattern)] % len(chord)] + octave + 12 * (pattern[k % len(pattern)] // len(chord))
        vel = 0.75 + 0.25 * ((k % 4) == 0) + rng.uniform(-0.06, 0.06)
        song.add(pluck(hz(m), sec(ring), bright, decay), start + song.b(t) + rng.uniform(0, 0.006), gain * vel, pan * (1 if k % 2 else -1), rev, dly)
        t += step; k += 1


# 01 FIRST LIGHT — D major colours. Crackly tape pad alone, plucks arrive, then a soft 84 bpm beat.
def first_light():
    s = Song(58, 84)
    prog = [[50, 57, 61, 64, 66], [47, 54, 57, 62, 64], [43, 50, 54, 59, 62], [45, 52, 57, 59, 64]]  # Dmaj9, Bm11, Gmaj9, A6sus
    bar = s.b(4)
    for i in range(int(58 / bar) + 1):
        ch = prog[i % 4]
        s.add(warm_pad(ch, sec(bar + 1.5), fc=700 + 900 * min(1, i / 8), attack=1.5), i * bar, 0.16 + 0.2 * min(1, i / 6), 0, rev=0.5)
    # plucks from bar 3: a falling-then-rising figure, new every pass
    motif = [4, 2, 3, 1, 2, 0, 1, 3]
    for i in range(3, int(58 / bar)):
        ch = prog[i % 4]
        pat = motif if i % 2 else motif[::-1]
        arp(s, ch, i * bar, 4, 0.5, pat, octave=12, gain=0.18 + 0.1 * min(1, (i - 3) / 3), rev=0.45, dly=0.25, bright=0.35)
    # beat from bar 6: soft kick, rim on 3, shaker 8ths
    for i in range(6, int(56 / bar)):
        t0 = i * bar
        s.add(kick(tone=46, punch=0.4), t0, 0.55); s.add(kick(tone=46, punch=0.4), t0 + s.b(2.5), 0.35)
        s.add(rim(), t0 + s.b(1), 0.22, 0.1, rev=0.25); s.add(rim(), t0 + s.b(3), 0.22, 0.1, rev=0.25)
        for e in range(8):
            s.add(shaker(), t0 + s.b(e * 0.5 + (0.07 if e % 2 else 0)), 0.1 + 0.05 * (e % 2), 0.35)
        root = ch_root = prog[i % 4][0] - 12
        s.add(bass(hz(root), sec(s.b(3.4)), 1.2), t0, 0.5)
    return s.render(rev_s=3.0, crackle_level=0.11, fade_in=2.5, fade_out=4.0)


# 02 SIGNAL — F minor, 98 bpm shuffled broken beat, deep bass, a looping plucked phrase through a lo-fi filter.
def signal():
    s = Song(57, 98)
    prog = [[53, 56, 60, 63, 67], [49, 56, 60, 63], [51, 55, 58, 62], [48, 55, 58, 63]]  # Fm9, Dbmaj7, Eb(add9)/Eb, Cm7(11)
    bar = s.b(4)
    sw = 0.09  # swing in beats on off-16ths
    phrase = [(0, 4), (0.75, 3), (1.5, 2), (2.25, 4), (2.75, 1), (3.5, 2)]  # (beat, chord tone)
    for i in range(int(57 / bar) + 1):
        t0 = i * bar; ch = prog[i % 4]
        s.add(warm_pad(ch, sec(bar + 1), fc=1100, attack=0.4), t0, 0.28, 0, rev=0.4)
        # the loop: lo-fi, filtered like an old sampler
        for (b, ti) in phrase:
            m = ch[ti % len(ch)] + 12
            x = pluck(hz(m), sec(1.3), 0.6, 0.995)
            x = bp(x, 350, 3200)
            s.add(x, t0 + s.b(b + (sw if (b * 4) % 2 else 0)), 0.34, -0.25 if b < 2 else 0.25, rev=0.3, dly=0.22)
        if i >= 2:
            # broken beat: kick 1, 2.75, (3.5); snare 2 & 4 with ghost notes; shuffled hats
            for kb in [0, 1.75, 2.5]:
                s.add(kick(tone=44, punch=0.9), t0 + s.b(kb), 0.85 if kb == 0 else 0.6)
            for sb in [1, 3]:
                s.add(snare(tone=180, snap=0.8), t0 + s.b(sb), 0.5, 0.05, rev=0.18)
            s.add(snare(tone=200, snap=0.4), t0 + s.b(3.75 + sw), 0.12, 0.1)
            for e in range(16):
                if e % 4 == 0 and rng.random() < 0.3: continue
                s.add(hat(), t0 + s.b(e * 0.25 + (sw if e % 2 else 0)), 0.11 + 0.06 * (e % 2 == 0), 0.3)
            if i % 2: s.add(hat(open_=True), t0 + s.b(3.5), 0.08, -0.3, rev=0.2)
            # bass: root, then a move to the fifth
            r = ch[0] - 24
            s.add(bass(hz(r), sec(s.b(1.6)), 1.8, 300), t0, 0.62)
            s.add(bass(hz(r), sec(s.b(0.6)), 1.8, 300), t0 + s.b(1.75), 0.5)
            s.add(bass(hz(r + 7), sec(s.b(1.2)), 1.8, 300), t0 + s.b(2.5), 0.5)
    return s.render(rev_s=2.2, crackle_level=0.06, fade_in=0.5, fade_out=3.5, delay_beats=0.75)


# 03 THE LONG WAY — A major / F# minor, 92 bpm half-time, harp arpeggios over swelling strings.
def the_long_way():
    s = Song(58, 92)
    prog = [[57, 64, 68, 71, 73], [61, 64, 68, 71], [54, 61, 64, 68, 69], [50, 57, 61, 64, 66]]  # Amaj9, C#m7, F#m(add9), Dmaj9(13)
    bar = s.b(4)
    up = [0, 1, 2, 3, 4, 5, 6, 7]  # rising run across two octaves
    for i in range(int(58 / bar) + 1):
        t0 = i * bar; ch = prog[i % 4]
        s.add(string_pad([m - 12 for m in ch[:4]], sec(bar + 1.2), attack=1.6, release=1.2, fc=1800 + 600 * (i % 2)), t0, 0.22 + 0.2 * min(1, i / 6), 0, rev=0.55)
        if i >= 1:
            pat = up if i % 2 == 0 else up[::-1]
            arp(s, ch, t0, 4, 0.25, pat, octave=0, gain=0.22, pan=0.35, rev=0.5, bright=0.55, decay=0.997, ring=2.2)
        if i >= 4:
            s.add(kick(tone=45, punch=0.6), t0, 0.7)
            s.add(kick(tone=45, punch=0.6), t0 + s.b(2.75), 0.45)
            s.add(snare(tone=175, snap=0.55), t0 + s.b(2), 0.42, 0, rev=0.35)
            for e in range(8):
                s.add(shaker(), t0 + s.b(e * 0.5), 0.09 + 0.04 * (e % 2), -0.3)
            s.add(bass(hz(ch[0] - 24), sec(s.b(3.6)), 1.1), t0, 0.5)
        # a held top note that sings over the changes
        if i >= 6 and i % 2 == 0:
            m = ch[-1] + 12
            s.add(ep(hz(m), sec(3.0)) * 0.6, t0 + s.b(1), 0.2, 0.15, rev=0.6, dly=0.3)
    return s.render(rev_s=3.2, crackle_level=0.04, fade_in=1.5, fade_out=4.5, delay_beats=1.5)


# 04 TRUTH SERUM — G minor, 122 bpm. Four on the floor, rolling bass, filtered stabs that open up.
def truth_serum():
    s = Song(60, 122)
    s.tilt_low = 0.78
    prog = [[55, 58, 62, 65], [51, 55, 58, 62], [53, 57, 60, 64], [50, 53, 57, 60]]  # Gm7, Ebmaj7, F(add9)…, Dm7
    bar = s.b(4)
    bars = int(60 / bar)
    stab_rhythm = [0.5, 1.75, 2.5, 3.25]
    for i in range(bars + 1):
        t0 = i * bar; ch = prog[(i // 2) % 4]
        open_k = min(1.0, i / (bars * 0.7))
        if i >= 2:
            for q in range(4):
                s.add(kick(tone=50, punch=1.0), t0 + s.b(q), 0.75); s.duck(t0 + s.b(q), 0.6, 0.25)
                s.add(hat(), t0 + s.b(q + 0.5), 0.24, 0.25)
            s.add(snare(tone=190, snap=0.9), t0 + s.b(1), 0.42, 0, rev=0.2)
            s.add(snare(tone=190, snap=0.9), t0 + s.b(3), 0.42, 0, rev=0.2)
            for e in range(16):
                s.add(shaker(), t0 + s.b(e * 0.25), 0.06 + 0.03 * (e % 2), -0.35)
        # rolling 16th bass, root-octave-fifth
        if i >= 1:
            r = ch[0] - 24
            seq = [0, 12, 0, 7, 0, 12, 10, 7]
            for e, iv in enumerate(seq * 2):
                if e % 4 == 0 and i >= 2: continue  # leave room for the kick
                s.add(bass(hz(r + iv), sec(s.b(0.22)), 2.0, 700), t0 + s.b(e * 0.25), 0.22)
        # stabs: chord hits through a lowpass that opens across the track
        for sb in stab_rhythm:
            x = sum(supersaw(hz(m + 12), sec(s.b(0.35)), 5, 0.01) for m in ch) / len(ch)
            x = lp(x, 900 + 6000 * open_k ** 1.4, 2) * adsr(len(x), 0.003, 0.08, 0.4, 0.05)
            s.add(x, t0 + s.b(sb), 0.8, 0.15 if sb > 2 else -0.15, rev=0.25, dly=0.3)
        # plucked counter-line in the second half
        if i >= 4:
            arp(s, ch, t0, 4, 0.75, [3, 1, 2, 0, 2], octave=24, gain=0.14 + 0.08 * (i >= bars // 2), rev=0.35, dly=0.35, bright=0.7)
        s.add(warm_pad(ch, sec(bar * 2 + 1), fc=700 + 1200 * open_k, attack=0.5), t0, 0.16, 0, rev=0.4) if i % 2 == 0 else None
    return s.render(rev_s=1.8, crackle_level=0.0, wow=False, fade_in=0.2, fade_out=3.0, delay_beats=0.75)


# 05 QUIET HOURS — Eb major, 70 bpm. Gentle plucks, low hum, thinning out to silence.
def quiet_hours():
    s = Song(56, 70)
    prog = [[51, 58, 62, 65], [56, 60, 63, 67, 70], [48, 55, 58, 63], [46, 53, 58, 60]]  # Ebmaj7, Abmaj9, Cm7, Bbsus2
    bar = s.b(4)
    bars = int(56 / bar)
    for i in range(bars + 1):
        t0 = i * bar; ch = prog[i % 4]
        thin = max(0.0, 1 - i / bars) ** 1.6
        s.add(warm_pad(ch, sec(bar + 2), fc=600 + 700 * thin, attack=2.0), t0, 0.35 * (0.25 + 0.75 * thin), 0, rev=0.6)
        s.add(sine(hz(ch[0] - 24), sec(bar + 1)) * adsr(sec(bar + 1), 1.0, 0.5, 0.8, 1.0), t0, 0.18 * thin, 0)
        # plucks: fewer each bar
        notes = [(0, 3), (1, 2), (1.5, 1), (2.5, 3), (3, 0)]
        keep = max(1, int(len(notes) * thin + 0.5))
        for (b, ti) in notes[:keep]:
            s.add(pluck(hz(ch[ti % len(ch)] + 12), sec(3.0), 0.3, 0.998), t0 + s.b(b) + rng.uniform(0, 0.02), 0.28, 0.3 if ti % 2 else -0.3, rev=0.6, dly=0.3)
        if 2 <= i < bars - 2:
            s.add(kick(tone=42, punch=0.2), t0, 0.35)
            s.add(rim(), t0 + s.b(2), 0.12, 0, rev=0.4)
    return s.render(rev_s=3.6, crackle_level=0.08, fade_in=2.0, fade_out=7.0, delay_beats=1.0)


SONGS = [('track-01', first_light), ('track-02', signal), ('track-03', the_long_way), ('track-04', truth_serum), ('track-05', quiet_hours)]
if __name__ == '__main__':
    for i, (name, fn) in enumerate(SONGS, 1):
        if only and str(i) not in only: continue
        save(name, fn())

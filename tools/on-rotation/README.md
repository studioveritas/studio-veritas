# On rotation: the music generator

The code that made the five tracks and sleeves in `public/rotation/`. Every sound is made from
scratch: piano, organ, mallets, a twisting filtered arp, a wordless synth choir and low voice (vowel formants,
no words), detuned-saw leads, reese and sub bass, broken beats, claps, congas, bending cymbals, risers,
plucked strings, tape warble, crackle and reverb.
There are no samples or recordings, so no royalties are owed.

```bash
pip install numpy scipy cairocffi        # plus ffmpeg on the machine
python3 songs2.py ../../public/rotation  # the current five (~2 min to render); add 1–5 to render just those
python3 songs.py /tmp/v1                  # the first, shorter versions
python3 covers.py /tmp/covers             # 1200px PNG sleeves; scale to 600px JPEGs for the site
```

The covers use IBM Plex Mono, installed as TTF (convert the site's woff2 with fontTools).

Each track is a function in `songs.py` (chords, tempo, arrangement). The levels come out at −14 LUFS
with true peaks under −1 dB, checked after encoding.

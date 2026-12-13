# On rotation

The record player holds the five tracks the studio has on repeat.

**Where it is now:** §10 *On rotation* on the hidden one-page index (`/index`), laid out in the page: a large record on its plinth, the controls and the five tracks. Opening an arcade game (§09) pauses the music.

**Not on the home page yet.** The home-page version (a small sleeve top left that opens a pop-out) is built and tested: `<OnRotation variant="chip" … />`. To switch it on, add it to `app/page.tsx` as on the `preview/on-rotation` branch.

The rest of this guide describes both versions.

**Closed:** a small record sleeve top left, mirroring the clock and day/night toggle on the right. While music plays, the record slides out of the sleeve and spins. A visitor can put the player away and keep listening.

**Open:** a pop-out in the site's style. It holds:

- the record turning at 33⅓, with the track's sleeve as its label, and a tonearm that swings on and off
- the title typing out, then the artist
- progress, back / play / skip / mute
- the five tracks to pick from

After the fifth track it goes back to the first.

It never starts by itself; music only plays when someone presses play. Leaving the home page stops it. Phone lock screens and headphone buttons show the track and sleeve, and can pause and skip.

Everything you change is in **`components/on-rotation-data.js`**.

---

## Turn it off (and on again)

Either way works:

- **In the code:** set `enabled: false` in `components/on-rotation-data.js` and publish.
- **Without touching code:** in Vercel, go to the project, then **Settings → Environment Variables**. Add `ON_ROTATION_ENABLED` = `false`, then redeploy. To bring the player back, delete the variable and redeploy.

When it's off, §10 disappears from /index (and from its contents list), and nothing of the player loads.

---

## Change the five tracks (our own audio)

1. Put the files in `public/rotation/`:
   - **Audio:** `.m4a` (AAC) or `.mp3`, 128–192 kbps. A 4-minute track is about 4–6 MB.
   - **Sleeve:** a square `.jpg`, 600 × 600.
2. List them in `tracks`, in order:

```js
{ title: 'Track name', artist: 'Artist', art: '/rotation/track-1.jpg', audio: '/rotation/track-1.m4a' },
```

Five is the most it shows. Fewer works too.

**Before real music goes live: the licence.** Playing commercial music on a business website counts as making it public, and in the Netherlands that needs a licence from **Buma/Stemra and Sena** (apply through MijnLicentie; check *achtergrondmuziek online*, background music online). The alternative is music you have the rights to:

- tracks made for the studio
- tracks an artist has given you permission to use
- royalty-free music with a licence that covers websites

The test tracks on the preview are royalty-free; they were made for testing.

---

## Play through Spotify instead

Set `source: 'spotify'` and give each track its Spotify share link (Spotify → ⋯ → Share → Copy song link):

```js
{ title: 'Track name', artist: 'Artist', art: '/rotation/track-1.jpg', spotify: 'https://open.spotify.com/track/…' },
```

What changes:

- **Spotify's own player does the playing**, shown inside the pop-out (Spotify's rules require their player to be visible).
- Spotify only loads when a visitor presses play, so nothing from Spotify runs on the page before that.
- **Visitors not signed in to Spotify hear 30-second previews.** Signed-in visitors on a computer usually get the full track.
- **Spotify's player has no mute**, so the mute button pauses and resumes.
- No progress bar to drag; the record spins while Spotify plays.

**Optional: fill the five from your playlist automatically.**

1. Make the playlist public and paste its link into `spotifyPlaylist`.
2. Create an app at developer.spotify.com. In Vercel, add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`, then redeploy.

The home page then takes the first five tracks of the playlist (titles, artists, sleeves) and checks again every hour. If Spotify is down or the keys stop working, it falls back to the list in the file.

This only reads a public playlist. No one signs in, and there are no tokens to renew every six months. Note that Spotify's free *Personal* tier is for non-commercial use; a business site may need Spotify's *Business* tier.

`spotifyPlaylist` also adds a *Follow the playlist on Spotify* link at the bottom of the pop-out, whichever source you use.

---

## The current five

The current five were made for the studio in December 2026 (second version, about 90 seconds each):

1. *First Light*: piano and a low, wordless voice; dawn into a warm peak.
2. *Signal*: a twisting arpeggio over a broken beat; high energy.
3. *The Long Way*: piano house that builds and releases.
4. *Truth Serum*: the peak, with a big synth hook and a playful mallet break.
5. *Quiet Hours*: marimba over keys and choir; soothing.

They take their mood from Bonobo, Bicep and The Blaze, but they're original:
- Every sound was generated with code, with new melodies and chords.
- There are no samples or recordings.
- The "choir" and "voice" are synthesised vowel sounds, with no words and no real singers.

No one is owed royalties, and no licence is needed to play them.

None of those artists are credited, and the tracks must not be described as "in the style of" or "for fans of" them anywhere on the site.

Music made by a computer may not be protected by copyright, so others could reuse these tracks. Commission a producer if the studio needs to own its music outright.

The code that made them is in `tools/on-rotation/` (not part of the website): `songs2.py` is the current version, `songs.py` the first. Any track can be changed and made again in a couple of minutes.

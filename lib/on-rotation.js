// Server side of ON ROTATION: decides whether the player shows, and which five tracks it gets.
// Order of play:
//   1. off if ON_ROTATION_ENABLED=false (Vercel) or enabled: false (components/on-rotation-data.js)
//   2. source 'spotify' only: the first five of the Spotify playlist, if SPOTIFY_CLIENT_ID /
//      SPOTIFY_CLIENT_SECRET are set and spotifyPlaylist is filled in (checked at most once an hour)
//   3. otherwise the five written in on-rotation-data.js
// Any Spotify problem (bad keys, playlist gone, Spotify down) falls back to 3. The home page never breaks.

import { ON_ROTATION } from '@/components/on-rotation-data'

const MAX = 5

export function rotationEnabled(env = process.env) {
  if (String(env.ON_ROTATION_ENABLED || '').trim().toLowerCase() === 'false') return false
  return ON_ROTATION.enabled !== false
}

export const spotifyId = (url, kind) => {
  const m = String(url || '').match(new RegExp(`(?:open\\.spotify\\.com/(?:intl-[a-z-]+/)?${kind}/|spotify:${kind}:)([A-Za-z0-9]{22})`))
  return m ? m[1] : null
}

const clean = (t) => ({
  title: String(t.title || '').trim(),
  artist: String(t.artist || '').trim(),
  art: t.art || null,
  audio: t.audio || null,
  spotify: t.spotify || null,
  duration: t.duration || null,
})

export async function rotationTracks(env = process.env, fetcher = fetch) {
  if (!rotationEnabled(env)) return null
  const source = ON_ROTATION.source === 'spotify' ? 'spotify' : 'files'
  let tracks = ON_ROTATION.tracks.map(clean)
  let from = 'list'

  const playlist = spotifyId(ON_ROTATION.spotifyPlaylist, 'playlist')
  // our own files are always exactly the list we wrote; the playlist only fills Spotify playback
  if (source === 'spotify' && playlist && env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET) {
    try {
      const fromSpotify = await playlistTracks(playlist, env, fetcher)
      if (fromSpotify.length) { tracks = fromSpotify; from = 'spotify' }
    } catch (err) {
      console.warn('[on-rotation] Spotify playlist unavailable, using the list in on-rotation-data.js:', String(err?.message || err).slice(0, 160))
    }
  }

  tracks = tracks.filter((t) => t.title && t.artist && (source === 'spotify' ? t.spotify : t.audio)).slice(0, MAX)
  if (!tracks.length) return null
  return { source, tracks, from, playlist: ON_ROTATION.spotifyPlaylist || null }
}

// Client Credentials: an app token, no visitor or account sign-in, no refresh token to expire.
// Reads a public playlist only.
async function playlistTracks(id, env, fetcher) {
  const basic = Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')
  const tok = await fetcher('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
    next: { revalidate: 3000 },
  })
  if (!tok.ok) throw new Error(`token ${tok.status}`)
  const { access_token } = await tok.json()
  const res = await fetcher(`https://api.spotify.com/v1/playlists/${id}/items?limit=${MAX + 5}`, {
    headers: { Authorization: `Bearer ${access_token}` },
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`playlist ${res.status}`)
  const data = await res.json()
  return (data.items || [])
    .map((row) => row?.item || row?.track) // the field is `item` since 2026, `track` before
    .filter((t) => t && t.type !== 'episode' && t.name)
    .slice(0, MAX)
    .map((t) => clean({
      title: t.name,
      artist: (t.artists || []).map((a) => a.name).join(', '),
      art: t.album?.images?.[0]?.url || null,
      spotify: t.external_urls?.spotify || (t.id ? `https://open.spotify.com/track/${t.id}` : null),
      duration: t.duration_ms ? Math.round(t.duration_ms / 1000) : null,
    }))
}

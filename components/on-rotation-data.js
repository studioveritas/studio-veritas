// ON ROTATION: the five tracks the studio has on repeat, in the vinyl player on the home page.
// How to change the tracks, switch to Spotify, or turn the player off: ON-ROTATION.md
//
// Turning it off (either works):
//   1. here: enabled: false, then publish, or
//   2. without touching code: in Vercel → Settings → Environment Variables, add
//      ON_ROTATION_ENABLED = false, then redeploy. Delete the variable (and redeploy) to bring it back.

export const ON_ROTATION = {
  enabled: true,

  // 'files'   — our own audio files (uploaded to the site or a storage service). The full player:
  //             spinning record, play / pause, skip, mute, progress, plays on to the next track.
  // 'spotify' — Spotify's own player does the playing, inside our pop-out. Visitors who aren't signed
  //             in to Spotify hear 30-second previews; Spotify has no mute, so mute pauses instead.
  source: 'files',

  // Optional: link to the public Spotify playlist the five come from ("Follow the playlist" link).
  // With SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET set in Vercel, the site also fills the five
  // tracks (titles, artists, sleeves) from this playlist every hour. See ON-ROTATION.md.
  spotifyPlaylist: '',

  // The five. title and artist are required; art is a square sleeve (600 × 600 JPEG is plenty).
  // audio: the file to play (source 'files'). spotify: the track's share link (source 'spotify').
  // TEST TRACKS: made for testing, royalty-free. Replace before this goes live.
  tracks: [
    { title: 'Night Shift', artist: 'Veritas Sound System (test)', art: '/labs/rotation/rotation-01.jpg', audio: '/labs/rotation/rotation-01.m4a' },
    { title: 'Slow Walk', artist: 'Veritas Sound System (test)', art: '/labs/rotation/rotation-02.jpg', audio: '/labs/rotation/rotation-02.m4a' },
    { title: 'Above the Clouds', artist: 'Veritas Sound System (test)', art: '/labs/rotation/rotation-03.jpg', audio: '/labs/rotation/rotation-03.m4a' },
    { title: 'Neon Grid', artist: 'Veritas Sound System (test)', art: '/labs/rotation/rotation-04.jpg', audio: '/labs/rotation/rotation-04.m4a' },
    { title: 'Pulse', artist: 'Veritas Sound System (test)', art: '/labs/rotation/rotation-05.jpg', audio: '/labs/rotation/rotation-05.m4a' },
  ],
}

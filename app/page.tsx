import { Experience } from '@/components/experience'
import { WORK } from '@/components/work-data'
import { OnRotation } from '@/components/on-rotation'
import { rotationTracks } from '@/lib/on-rotation'

const WORK_LIST = WORK.map((w: { client: string; subheading: string }) => `${w.client} (${w.subheading})`).join(', ')

// The home page is rebuilt at most once an hour, so a Spotify playlist behind ON ROTATION stays current.
export const revalidate = 3600

export default async function Home() {
  const rotation = await rotationTracks()
  return (
    <>
      <Experience workList={WORK_LIST} />
      {rotation && <OnRotation source={rotation.source} tracks={rotation.tracks} playlist={rotation.playlist} />}
    </>
  )
}

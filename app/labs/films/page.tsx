import { notFound } from 'next/navigation'
import { CaseStudy } from '@/components/case-study'
import { caseStudyView } from '@/lib/work-view'

// TEST PAGE for the film pop-out player (Dec 2026): /labs/films
// The real Canyon case study with three short test films attached, so the player can be
// tried before any real films go on a live case study. Hidden: not linked, not in the
// sitemap, not indexed. Delete this folder and public/labs/ once the real films are live.

export const metadata = {
  title: 'Film player test — Studio Veritas',
  robots: { index: false, follow: false },
}

const TEST_FILMS = [
  { title: 'Test film one: the climb', src: '/labs/films/film-01.mp4', poster: '/labs/films/poster-01.jpg', duration: '0:40', captions: '/labs/films/film-01.vtt', description: 'Placeholder. The real films run 8 to 10 minutes.' },
  { title: 'Test film two: the descent', src: '/labs/films/film-02.mp4', poster: '/labs/films/poster-02.jpg', duration: '0:40', captions: '/labs/films/film-02.vtt' },
  { title: 'Test film three: the finish', src: '/labs/films/film-03.mp4', poster: '/labs/films/poster-03.jpg', duration: '0:40', captions: '/labs/films/film-03.vtt' },
]

export default function FilmPlayerTest() {
  const view = caseStudyView('canyon', 'public')
  if (!view) notFound()
  const work = { ...view.work, caseStudy: { ...view.work.caseStudy, films: TEST_FILMS } }
  return <CaseStudy {...view} work={work} />
}

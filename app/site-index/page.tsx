// /index — the hidden one-page index of the whole site (stripe.dev-style, parallax).
// Lives in app/site-index/ and is served at /index by a rewrite in next.config.js: a folder
// named "index" would be built as index.html and replace the home page.
//
// HIDDEN: not in the menu, the sitemap or /llms.txt, and marked noindex. Reach it by typing
// studio-veritas.com/index. It has no copy of its own: every word and photo comes from the
// same data files the rest of the site reads, so it can never drift from the real pages.
//   work + case studies   components/work-data.js (public work only, via lib/work-view.js)
//   services              components/services-data.js
//   clients               components/clients-data.js
//   news                  components/news-data.js
//   home copy, principles, team, For companies / agencies   imported in components/site-index.jsx
//   §10 On rotation        components/on-rotation-data.js (via lib/on-rotation.js; hidden when switched off)
// Private (client-only) case studies never reach this page.

import { SiteIndex } from '@/components/site-index'
import { workView, caseStudyView } from '@/lib/work-view'
import { CASE_STUDIES, PRIVATE_SLUGS } from '@/components/work-data'
import { SERVICE_AREAS } from '@/components/services-data'
import { CLIENTS } from '@/components/clients-data'
import { NEWS } from '@/components/news-data'
import { rotationTracks } from '@/lib/on-rotation'

export const metadata = {
  title: 'Index — Studio Veritas',
  description: 'Everything Studio Veritas does, on one page.',
  alternates: { canonical: '/index' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

// rebuilt at most once an hour, so a Spotify playlist behind §10 On rotation stays current
export const revalidate = 3600

export default async function IndexPage() {
  const rotation = await rotationTracks()
  // §11 Merch pre-order count: MERCH_PREORDERS in Vercel overrides the number in components/merch-data.js
  const merchPreorders = Number.isFinite(parseInt(process.env.MERCH_PREORDERS || '', 10)) ? parseInt(process.env.MERCH_PREORDERS as string, 10) : null
  const { items, tags } = workView('public')
  const cases = CASE_STUDIES.map((w: { slug: string }) => {
    const v = caseStudyView(w.slug, 'public')
    if (!v) return null
    const { work } = v
    const cs = work.caseStudy
    return {
      slug: work.slug,
      name: work.name,
      client: work.client,
      title: work.title,
      sub: work.sub,
      accent: cs.accent || '#5683DD',
      intro: cs.intro || '',
      positioning: cs.positioning || '',
      resultStat: cs.resultStat || null,
      sections: cs.sections || [],
      masterSrc: cs.masterSrc,
      masterSrcSet: cs.masterSrcSet || '',
      masterPosition: cs.masterPosition || '',
      images: (cs.images || []).map((im: string | { src: string; alt?: string }) => {
        const src = typeof im === 'string' ? im : im.src
        return { src, alt: typeof im === 'string' ? '' : im.alt || '', srcSet: cs.imageSrcSets?.[src] || '' }
      }),
    }
  }).filter(Boolean)
  const news = NEWS.map((n: { slug: string; name: string; title: string; tile?: string; image?: string; imageAlt?: string; sections?: unknown[]; comingSoon?: boolean }) => ({
    slug: n.slug, name: n.name, title: n.title, tile: n.tile || '', image: n.image || n.tile || '', imageAlt: n.imageAlt || '', sections: n.sections || [], comingSoon: !!n.comingSoon,
  }))
  const services = SERVICE_AREAS.map(({ work, ...a }: { id: string; anchor: string; title: string; desc: string; tag: string; items: string[][]; work: string[] }) => ({
    ...a,
    related: work.map((slug) => items.find((w: { slug: string; href: string | null }) => w.slug === slug && w.href)).filter(Boolean),
  }))

  return (
    <SiteIndex
      items={items}
      tags={tags}
      cases={cases}
      services={services}
      clients={CLIENTS}
      news={news}
      privateCount={PRIVATE_SLUGS.length}
      rotation={rotation}
      merchPreorders={merchPreorders}
    />
  )
}

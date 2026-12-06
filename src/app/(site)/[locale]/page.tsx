import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import {
  formatDateByLocale,
  formatSeoTitle,
  getCoverForArticle,
  getSiteUrl,
  isLocale,
  type Locale,
  uiCopy,
} from '@/lib/site'

export const dynamic = 'force-dynamic'

type Story = {
  title: string
  excerpt: string
  category: string
  categorySlug?: string
  date: string
  image: string
  imageAlt: string
  slug: string
  readingTime: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(
      locale === 'en'
        ? 'PratiGuide: practical guides with sources and direct answers'
        : locale === 'es'
          ? 'PratiGuide: guías prácticas con fuentes y respuesta directa'
          : 'PratiGuide: guias práticos para você resolver sozinho',
    ),
    description: copy.footerTagline,
    alternates: {
      canonical: `${base}/${locale}`,
      languages: {
        pt: `${base}/pt`,
        en: `${base}/en`,
        es: `${base}/es`,
        'x-default': `${base}/pt`,
      },
    },
  }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const safeLocale: Locale = locale
  const copy = uiCopy[safeLocale]
  const payload = await getPayload({ config: configPromise })

  const [articlesResult, categoriesResult] = await Promise.all([
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: { _status: { equals: 'published' } },
      depth: 1,
      limit: 18,
      sort: '-publishedAt',
    }),
    payload.find({
      collection: 'categories',
      locale: safeLocale,
      limit: 20,
      sort: 'order',
      depth: 0,
    }),
  ])

  const stories: Story[] = articlesResult.docs
    .filter((article) => Boolean(article.title && article.slug))
    .map((article) => {
      const catObj = typeof article.category === 'object' && article.category ? article.category : null
      const categoryName = catObj ? String(catObj.name ?? 'Homelab') : 'Homelab'
      const categorySlug = catObj?.slug ? String(catObj.slug) : undefined
      const cover = getCoverForArticle({
        title: article.title,
        slug: article.slug,
        categorySlug,
        categoryName,
        locale: safeLocale,
      })
      const heroUrl =
        typeof article.heroImage === 'object' && article.heroImage?.url
          ? String(article.heroImage.url)
          : cover.src
      const heroAlt =
        typeof article.heroImage === 'object' && article.heroImage?.alt
          ? String(article.heroImage.alt)
          : cover.alt
      const dateSource = article.publishedAt ?? article.createdAt
      return {
        title: String(article.title ?? ''),
        excerpt: String(article.excerpt ?? ''),
        category: categoryName,
        categorySlug,
        date: formatDateByLocale(dateSource, safeLocale, true),
        image: heroUrl,
        imageAlt: heroAlt,
        slug: String(article.slug ?? article.id),
        readingTime: String(Math.max(6, Math.ceil(String(article.excerpt ?? '').length / 22))),
      }
    })

  const categoryList = categoriesResult.docs
    .filter((cat) => Boolean(cat.slug && cat.name))
    .slice(0, 6)
    .map((cat) => ({
      name: String(cat.name),
      href: `/${safeLocale}/${String(cat.slug)}`,
    }))

  if (!stories.length) {
    return (
      <main className="search-page site-container">
        <header>
          <span className="section-kicker">PratiGuide</span>
          <h1>{copy.tagline}</h1>
          <p className="hub-description">{copy.emptyCategory}</p>
        </header>
      </main>
    )
  }

  const lead = stories[0]
  const storyPath = (story: Story) => `/${safeLocale}/${story.slug}`

  return (
    <main className="magazine-page">
      <section className="lead-grid site-container" aria-label={copy.latest}>
        <div className="lead-stack">
          <article className="lead-story">
            <img src={lead.image} alt={lead.imageAlt} width={1600} height={900} />
            <div className="story-shade" />
            <div className="lead-copy">
              <span className="story-category">{lead.category}</span>
              <h1>{lead.title}</h1>
              <p>{lead.excerpt}</p>
              <div className="story-meta">
                <span>{lead.date}</span>
                <span>
                  {lead.readingTime} {copy.minRead}
                </span>
              </div>
              <a className="story-link" href={storyPath(lead)}>
                {copy.readGuide} <span aria-hidden="true">→</span>
              </a>
            </div>
          </article>

          <div className="secondary-stories">
            {stories.slice(1, 3).map((story) => (
              <article className="secondary-story" key={story.slug}>
                <img src={story.image} alt={story.imageAlt} width={800} height={450} />
                <div className="story-shade" />
                <div className="secondary-copy">
                  <span className="story-category">{story.category}</span>
                  <h2>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h2>
                  <span>{story.date}</span>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="news-sidebar">
          <div className="section-heading compact">
            <h2>{copy.latest}</h2>
            <a href={`/${safeLocale}/busca`}>{copy.allGuides}</a>
          </div>
          <div className="latest-list">
            {stories.slice(0, 5).map((story) => (
              <article className="latest-item" key={`latest-${story.slug}`}>
                <img src={story.image} alt={story.imageAlt} width={90} height={76} />
                <div>
                  <time>{story.date}</time>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                </div>
              </article>
            ))}
          </div>

          <div className="category-box">
            <div className="section-heading compact">
              <h2>{copy.categories}</h2>
            </div>
            <div className="category-grid">
              {categoryList.map((category, index) => (
                <a href={category.href} key={category.href}>
                  <span className={`category-dot dot-${index}`} />
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <section className="section-block site-container">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{copy.trending}</span>
            <h2>{copy.trending}</h2>
          </div>
          <a href={`/${safeLocale}/busca`}>{copy.allGuides} →</a>
        </div>
        <div className="trending-grid">
          {stories.slice(0, 4).map((story, index) => (
            <article className={`trending-card trend-${index + 1}`} key={`trend-${story.slug}`}>
              <a className="trending-image" href={storyPath(story)}>
                <img src={story.image} alt={story.imageAlt} width={800} height={450} />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </a>
              <div className="trending-copy">
                <span className="story-category text-category">{story.category}</span>
                <h3>
                  <a href={storyPath(story)}>{story.title}</a>
                </h3>
                <p>{story.excerpt}</p>
                <div className="story-meta dark-meta">
                  <span>{story.date}</span>
                  <span>
                    {story.readingTime} {copy.minRead}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="feature-band">
        <div className="site-container feature-layout">
          <div className="feature-main">
            <img
              src={(stories[3] ?? lead).image}
              alt={(stories[3] ?? lead).imageAlt}
              width={1200}
              height={675}
            />
            <div className="feature-overlay">
              <span className="story-category">{(stories[3] ?? lead).category}</span>
              <h2>{(stories[3] ?? lead).title}</h2>
              <p>{(stories[3] ?? lead).excerpt}</p>
              <a href={storyPath(stories[3] ?? lead)}>{copy.readGuide} →</a>
            </div>
          </div>
          <div className="feature-list">
            <div className="section-heading inverse">
              <h2>{copy.freshGuides}</h2>
            </div>
            {stories.slice(4, 8).map((story) => (
              <article key={`feature-${story.slug}`}>
                <img src={story.image} alt={story.imageAlt} width={110} height={86} />
                <div>
                  <span>{story.category}</span>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <time>{story.date}</time>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block site-container editorial-layout">
        <div>
          <div className="section-heading">
            <div>
              <span className="section-kicker">PratiGuide</span>
              <h2>{copy.freshGuides}</h2>
            </div>
          </div>
          <div className="editorial-grid">
            {stories.slice(6, 12).map((story) => (
              <article className="editorial-card" key={`editorial-${story.slug}`}>
                <a className="editorial-image" href={storyPath(story)}>
                  <img src={story.image} alt={story.imageAlt} width={600} height={338} />
                </a>
                <div>
                  <div className="editorial-meta">
                    <span>{story.category}</span>
                    <time>{story.date}</time>
                  </div>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <p>{story.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="editorial-sidebar">
          <div className="newsletter-card">
            <span>{copy.newsletter}</span>
            <h2>{copy.newsletterHero}</h2>
            <p>{copy.newsletterSub}</p>
            <form action="/api/newsletter" method="post">
              <input name="locale" type="hidden" value={safeLocale} />
              <input name="source" type="hidden" value="homepage" />
              <input name="company" type="text" className="sr-only" tabIndex={-1} autoComplete="off" />
              <label className="sr-only" htmlFor="newsletter-email">
                Email
              </label>
              <input
                id="newsletter-email"
                name="email"
                type="email"
                placeholder={copy.newsletterInputPlaceholder}
                required
              />
              <button type="submit">{copy.newsletterSubmit}</button>
            </form>
          </div>

          <div className="popular-widget">
            <div className="tab-title">
              <span>{copy.popular}</span>
              <span>{copy.recent}</span>
            </div>
            {stories.slice(0, 4).map((story, index) => (
              <article key={`popular-${story.slug}`}>
                <span>{index + 1}</span>
                <div>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <time>
                    {story.date} • {story.readingTime} {copy.minRead}
                  </time>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </section>
    </main>
  )
}

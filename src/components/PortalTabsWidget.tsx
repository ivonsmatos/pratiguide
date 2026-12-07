'use client'

import { useState } from 'react'

export type TabPostItem = {
  slug: string
  title: string
  date: string
  image: string
  imageAlt: string
  href: string
}

type Props = {
  recentLabel: string
  popularLabel: string
  recentItems: TabPostItem[]
  popularItems: TabPostItem[]
}

export function PortalTabsWidget({ recentLabel, popularLabel, recentItems, popularItems }: Props) {
  const [activeTab, setActiveTab] = useState<'recent' | 'popular'>('recent')
  const items = activeTab === 'recent' ? recentItems : popularItems

  return (
    <div className="nxp-tab-widget">
      <div className="nxp-tab-headers" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recent'}
          className={activeTab === 'recent' ? 'active' : ''}
          onClick={() => setActiveTab('recent')}
        >
          {recentLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'popular'}
          className={activeTab === 'popular' ? 'active' : ''}
          onClick={() => setActiveTab('popular')}
        >
          {popularLabel}
        </button>
      </div>
      <div className="nxp-compact-list nxp-tab-list" role="tabpanel">
        {items.map((post) => (
          <article className="nxp-compact-item" key={`${activeTab}-${post.slug}`}>
            <a className="nxp-compact-thumb" href={post.href}>
              <img src={post.image} alt={post.imageAlt} width={96} height={72} />
            </a>
            <div className="nxp-compact-copy">
              <div className="nxp-meta">
                <span>
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15.5 14" />
                  </svg>{' '}
                  {post.date}
                </span>
              </div>
              <h3>
                <a href={post.href}>{post.title}</a>
              </h3>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

import type { CollectionConfig } from 'payload'
import { answer } from '../fields/answer.ts'
import { localizedSeo } from '../fields/localizedSeo.ts'
import { publishedOrEditor } from '../access/publishedOrEditor.ts'

export const Tools: CollectionConfig = {
  slug: 'tools',
  versions: { drafts: true },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'component', '_status'],
    preview: (doc, { locale }) => {
      const safeLocale = locale === 'en' || locale === 'es' ? locale : 'pt'
      const slug = typeof doc?.slug === 'string' ? doc.slug : ''
      if (!slug) return ''
      return `/api/draft?collection=tools&locale=${safeLocale}&slug=${encodeURIComponent(slug)}`
    },
  },
  access: { read: publishedOrEditor },
  fields: [
    { name: 'name', type: 'text', localized: true, required: true },
    { name: 'slug', type: 'text', localized: true, required: true, unique: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: ['calculator', 'comparator', 'checklist'],
    },
    {
      name: 'component',
      type: 'text',
      admin: {
        description: 'Client component identifier rendered on the short tool route (e.g. "nas-raid").',
      },
    },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    { name: 'intro', type: 'richText', localized: true },
    { name: 'description', type: 'richText', localized: true },
    {
      name: 'faq',
      type: 'array',
      localized: true,
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
    { name: 'dataset', type: 'json' },
    localizedSeo,
    answer,
  ],
}

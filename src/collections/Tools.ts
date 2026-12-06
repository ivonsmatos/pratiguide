import type { CollectionConfig } from 'payload'
import { answer } from '../fields/answer.ts'
import { localizedSeo } from '../fields/localizedSeo.ts'
import { publishedOrEditor } from '../access/publishedOrEditor.ts'

export const Tools: CollectionConfig = {
  slug: 'tools',
  versions: { drafts: true },
  admin: { useAsTitle: 'name' },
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
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    { name: 'description', type: 'richText', localized: true },
    { name: 'dataset', type: 'json' },
    localizedSeo,
    answer,
  ],
}

import type { CollectionConfig } from 'payload'
import { answer } from '../fields/answer.ts'
import { localizedSeo } from '../fields/localizedSeo.ts'
import { publishedOrEditor } from '../access/publishedOrEditor.ts'
import { isAdminOrEditor } from '../access/roles.ts'

export const Pages: CollectionConfig = {
  slug: 'pages',
  versions: { drafts: true },
  admin: { useAsTitle: 'title' },
  access: {
    read: publishedOrEditor,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'slug', type: 'text', localized: true, required: true, unique: true },
    { name: 'body', type: 'richText', localized: true },
    localizedSeo,
    answer,
  ],
}

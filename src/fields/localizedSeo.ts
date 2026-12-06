import type { GroupField } from 'payload'

export const localizedSeo: GroupField = {
  name: 'seo',
  type: 'group',
  fields: [
    { name: 'metaTitle', type: 'text', localized: true, maxLength: 60 },
    { name: 'metaDescription', type: 'textarea', localized: true, maxLength: 160 },
    { name: 'ogImage', type: 'upload', relationTo: 'media' },
    { name: 'noIndex', type: 'checkbox', defaultValue: false },
  ],
}

import type { CollectionConfig } from 'payload'

export const Glossary: CollectionConfig = {
  slug: 'glossary',
  admin: { useAsTitle: 'term' },
  access: { read: () => true },
  fields: [
    { name: 'term', type: 'text', required: true, unique: true },
    { name: 'en', type: 'text' },
    { name: 'es', type: 'text' },
    { name: 'doNotTranslate', type: 'checkbox', defaultValue: false },
    { name: 'note', type: 'textarea' },
  ],
}

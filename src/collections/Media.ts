import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: {
    staticDir: 'media',
    imageSizes: [
      { name: 'thumbnail', width: 320, height: 180 },
      { name: 'card', width: 720, height: 405 },
      { name: 'hero', width: 1600 },
    ],
    mimeTypes: ['image/*', 'application/pdf'],
  },
  access: { read: () => true },
  fields: [
    { name: 'alt', type: 'text', localized: true },
    { name: 'caption', type: 'textarea', localized: true },
    { name: 'credit', type: 'text' },
    {
      name: 'focalPoint',
      type: 'group',
      fields: [
        { name: 'x', type: 'number', min: 0, max: 100, defaultValue: 50 },
        { name: 'y', type: 'number', min: 0, max: 100, defaultValue: 50 },
      ],
    },
  ],
}

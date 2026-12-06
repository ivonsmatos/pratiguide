import type { CollectionConfig } from 'payload'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: { useAsTitle: 'email' },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'locale', type: 'select', options: ['pt', 'en', 'es'], required: true },
    { name: 'interest', type: 'relationship', relationTo: 'categories' },
    { name: 'source', type: 'text' },
    { name: 'consentAt', type: 'date', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      required: true,
      options: ['pending', 'confirmed', 'unsubscribed'],
    },
    { name: 'confirmationToken', type: 'text', hidden: true },
  ],
}

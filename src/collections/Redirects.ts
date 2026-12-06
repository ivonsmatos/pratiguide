import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access/roles.ts'

export const Redirects: CollectionConfig = {
  slug: 'redirects',
  admin: { useAsTitle: 'from' },
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'from', type: 'text', required: true, unique: true },
    { name: 'to', type: 'text', required: true },
    { name: 'locale', type: 'select', options: ['pt', 'en', 'es'], required: true },
    { name: 'type', type: 'select', options: ['301', '302'], defaultValue: '301', required: true },
  ],
}

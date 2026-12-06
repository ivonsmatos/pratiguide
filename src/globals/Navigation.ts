import type { Field, GlobalConfig } from 'payload'
import { isAdmin } from '../access/roles.ts'

function navigationItems(): Field[] {
  return [
    { name: 'label', type: 'text', localized: true, required: true },
    { name: 'path', type: 'text', required: true },
  ]
}

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  access: {
    read: () => true,
    update: isAdmin,
  },
  fields: [
    { name: 'main', type: 'array', fields: navigationItems() },
    { name: 'footer', type: 'array', fields: navigationItems() },
  ],
}

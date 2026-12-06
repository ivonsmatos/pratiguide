import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access/roles.ts'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: {
    read: () => true,
    update: isAdmin,
  },
  fields: [
    { name: 'siteName', type: 'text', defaultValue: 'Pratiguide', required: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'socialLinks', type: 'array', fields: [{ name: 'url', type: 'text', required: true }] },
    { name: 'analyticsWebsiteId', type: 'text' },
  ],
}

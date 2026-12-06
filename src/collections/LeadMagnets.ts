import type { CollectionConfig } from 'payload'
import { publishedOrEditor } from '../access/publishedOrEditor.ts'

export const LeadMagnets: CollectionConfig = {
  slug: 'lead-magnets',
  admin: { useAsTitle: 'title' },
  versions: { drafts: true },
  access: { read: publishedOrEditor },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'file', type: 'upload', relationTo: 'media', required: true },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
  ],
}

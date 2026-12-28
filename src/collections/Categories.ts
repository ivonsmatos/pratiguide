import type { CollectionConfig } from 'payload'
import { isAdminOrEditor } from '../access/roles.ts'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'name' },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  fields: [
    { name: 'name', type: 'text', localized: true, required: true },
    { name: 'slug', type: 'text', localized: true, unique: true, required: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'parent', type: 'relationship', relationTo: 'categories' },
    { name: 'icon', type: 'text' },
    { name: 'order', type: 'number', defaultValue: 0 },
    {
      name: 'isSeries',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'When true, category stays out of the main menu until it reaches menuThreshold published articles in that locale.',
      },
    },
    {
      name: 'menuThreshold',
      type: 'number',
      defaultValue: 10,
      admin: {
        description: 'Minimum published articles required for a series category to join the main menu.',
      },
    },
  ],
}

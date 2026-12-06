import type { CollectionConfig } from 'payload'
import { canReadUsers, canUpdateUsers, isAdmin, isAdminField } from '../access/roles.ts'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'email' },
  access: {
    read: canReadUsers,
    create: isAdmin,
    update: canUpdateUsers,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'author',
      required: true,
      options: ['admin', 'editor', 'translator', 'author'],
      saveToJWT: true,
      access: {
        create: isAdminField,
        update: isAdminField,
      },
    },
  ],
}

import type { Access, FieldAccess } from 'payload'

export const isAdmin: Access = ({ req: { user } }) => user?.role === 'admin'

export const isAdminField: FieldAccess = ({ req: { user } }) => user?.role === 'admin'

export const isAdminOrEditor: Access = ({ req: { user } }) =>
  user?.role === 'admin' || user?.role === 'editor'

export const isStaff: Access = ({ req: { user } }) =>
  Boolean(user && ['admin', 'editor', 'translator', 'author'].includes(String(user.role)))

export const canReadUsers: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  return { id: { equals: user.id } }
}

export const canUpdateUsers: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  return { id: { equals: user.id } }
}

export const canCreateArticles: Access = ({ req: { user } }) =>
  Boolean(user && ['admin', 'editor', 'author'].includes(String(user.role)))

export const canUpdateArticles: Access = ({ req }) => {
  const user = req.user
  if (!user) return false
  if (user.role === 'admin' || user.role === 'editor') return true
  if (user.role === 'translator') {
    return req.locale === 'en' || req.locale === 'es'
  }
  if (user.role === 'author') {
    return req.locale === 'pt'
  }
  return false
}

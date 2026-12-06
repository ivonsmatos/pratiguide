import type { CollectionBeforeValidateHook } from 'payload'

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export const slugifyFromTitle: CollectionBeforeValidateHook = ({ data, req }) => {
  if (data && !data.slug && data.title && typeof data.title === 'string') {
    return { ...data, slug: slugify(data.title) }
  }

  if (req.locale === 'pt' && data?.translationStatus == null) {
    return { ...data, translationStatus: { en: 'pending', es: 'pending' } }
  }

  return data
}

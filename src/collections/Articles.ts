import type { CollectionConfig } from 'payload'
import { publishedOrEditor } from '../access/publishedOrEditor.ts'
import { canCreateArticles, canUpdateArticles, isAdminOrEditor } from '../access/roles.ts'
import { answer } from '../fields/answer.ts'
import { localizedSeo } from '../fields/localizedSeo.ts'
import { notifyIndexNowHook } from '../hooks/notifyIndexNowHook.ts'
import { queueAffiliateAnalysis } from '../hooks/queueAffiliateAnalysis.ts'
import { queueTranslations } from '../hooks/queueTranslations.ts'
import { slugifyFromTitle } from '../hooks/slugify.ts'

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishedAt', '_status'],
  },
  versions: { drafts: true },
  access: {
    read: publishedOrEditor,
    create: canCreateArticles,
    update: canUpdateArticles,
    delete: isAdminOrEditor,
  },
  hooks: {
    afterChange: [queueTranslations, notifyIndexNowHook, queueAffiliateAnalysis],
    beforeValidate: [slugifyFromTitle],
  },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'slug', type: 'text', localized: true, unique: true },
    { name: 'excerpt', type: 'textarea', localized: true },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'category', type: 'relationship', relationTo: 'categories', required: true },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'author', type: 'relationship', relationTo: 'authors', required: true },
    {
      name: 'content',
      type: 'blocks',
      localized: true,
      blocks: [
        {
          slug: 'richText',
          fields: [{ name: 'body', type: 'richText', required: true }],
        },
        {
          slug: 'directAnswer',
          fields: [
            { name: 'question', type: 'text', required: true },
            { name: 'answer', type: 'textarea', required: true },
          ],
        },
        {
          slug: 'steps',
          fields: [
            { name: 'title', type: 'text' },
            {
              name: 'items',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'description', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          slug: 'callout',
          fields: [
            { name: 'type', type: 'select', options: ['info', 'warning', 'tip'], required: true },
            { name: 'text', type: 'textarea', required: true },
          ],
        },
        {
          slug: 'code',
          fields: [
            { name: 'language', type: 'text', required: true },
            { name: 'code', type: 'code', required: true },
            { name: 'caption', type: 'text' },
          ],
        },
        {
          slug: 'faq',
          fields: [
            {
              name: 'items',
              type: 'array',
              required: true,
              fields: [
                { name: 'question', type: 'text', required: true },
                { name: 'answer', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          slug: 'sources',
          fields: [
            {
              name: 'items',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'url', type: 'text', required: true },
                { name: 'publisher', type: 'text' },
              ],
            },
          ],
        },
      ],
    },
    { name: 'entities', type: 'relationship', relationTo: 'glossary', hasMany: true },
    {
      name: 'translationStatus',
      type: 'json',
      defaultValue: { en: 'pending', es: 'pending' },
      admin: { readOnly: true },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'originLocale',
      type: 'select',
      defaultValue: 'pt',
      index: true,
      options: [
        { label: 'Português (PT)', value: 'pt' },
        { label: 'English (EN)', value: 'en' },
        { label: 'Español (ES)', value: 'es' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'localOnly',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'If checked, this post exists only in originLocale and is excluded from auto-translation, other locales listings, sitemaps and hreflang.',
      },
    },
    {
      name: 'manualPublishOnly',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Prevents scheduled cron jobs from auto-publishing this draft even when publishedAt is in the past.',
      },
    },
    {
      name: 'plannedToolCta',
      type: 'text',
      admin: {
        position: 'sidebar',
        description: 'Optional planned tool CTA label or slug; rendered only when the tool route exists.',
      },
    },
    {
      name: 'editorialLinks',
      type: 'json',
      admin: {
        description:
          'Planned internal links ({ kind, title, slug, anchor }). Rendered on the frontend only when target is published.',
      },
    },
    { name: 'lastFactCheckedAt', type: 'date' },
    { name: 'hasAffiliateLinks', type: 'checkbox', defaultValue: false },
    localizedSeo,
    answer,
  ],
}

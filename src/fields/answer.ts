import type { GroupField } from 'payload'

export const answer: GroupField = {
  name: 'answer',
  type: 'group',
  fields: [
    { name: 'targetQuestion', type: 'text', localized: true },
    { name: 'directAnswer', type: 'textarea', localized: true },
    {
      name: 'keyTakeaways',
      type: 'array',
      fields: [{ name: 'text', type: 'text', localized: true, required: true }],
    },
    { name: 'speakableSummary', type: 'textarea', localized: true },
  ],
}

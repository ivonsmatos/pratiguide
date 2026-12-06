import type { Access } from 'payload'

export const publishedOrEditor: Access = ({ req: { user } }) => {
  if (user && user.collection === 'users') {
    return true
  }

  return {
    _status: {
      equals: 'published',
    },
  }
}

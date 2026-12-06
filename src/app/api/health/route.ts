import configPromise from '@payload-config'
import { getPayload } from 'payload'

export async function GET() {
  try {
    const payload = await getPayload({ config: configPromise })
    await payload.find({ collection: 'users', limit: 1, overrideAccess: true })
    return Response.json({ status: 'ok' })
  } catch (error) {
    return Response.json(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 503 },
    )
  }
}

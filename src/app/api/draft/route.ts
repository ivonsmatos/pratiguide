import configPromise from '@payload-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { isLocale } from '@/lib/site'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const localeParam = searchParams.get('locale') ?? 'pt'
  const slug = (searchParams.get('slug') ?? '').trim()
  const collection = (searchParams.get('collection') ?? 'tools').trim()

  if (!isLocale(localeParam) || !slug) {
    return new Response('Missing or invalid locale/slug', { status: 400 })
  }

  const payload = await getPayload({ config: configPromise })
  const authResult = await payload.auth({ headers: request.headers })
  const user = authResult?.user

  if (!user) {
    return new Response('Unauthorized: sign in to Payload Admin to preview drafts.', { status: 401 })
  }

  if (collection !== 'tools' && collection !== 'articles') {
    return new Response('Unsupported collection', { status: 400 })
  }

  const found = await payload.find({
    collection,
    locale: localeParam,
    draft: true,
    overrideAccess: true,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    select: { slug: true },
  })

  if (!found.docs[0]?.slug) {
    return new Response('Document not found', { status: 404 })
  }

  const draft = await draftMode()
  draft.enable()

  redirect(`/${localeParam}/${found.docs[0].slug}`)
}

import configPromise from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim()
  if (!token) {
    return NextResponse.redirect(new URL('/pt/newsletter?status=invalid-token', request.url), 302)
  }

  const payload = await getPayload({ config: configPromise })
  const found = await payload.find({
    collection: 'subscribers',
    where: { confirmationToken: { equals: token } },
    limit: 1,
    overrideAccess: true,
  })

  const subscriber = found.docs[0]
  if (!subscriber) {
    return NextResponse.redirect(new URL('/pt/newsletter?status=invalid-token', request.url), 302)
  }

  const locale = subscriber.locale ?? 'pt'
  await payload.update({
    collection: 'subscribers',
    id: subscriber.id,
    data: { status: 'unsubscribed' },
    overrideAccess: true,
  })

  return NextResponse.redirect(new URL(`/${locale}/newsletter?status=unsubscribed`, request.url), 302)
}

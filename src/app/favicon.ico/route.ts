import { NextResponse } from 'next/server'
import { getSiteUrl } from '@/lib/site'

export function GET() {
  return NextResponse.redirect(`${getSiteUrl()}/icon.svg`, 301)
}

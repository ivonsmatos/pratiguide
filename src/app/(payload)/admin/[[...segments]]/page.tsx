import configPromise from '@payload-config'
import { generatePageMetadata, RootPage } from '@payloadcms/next/views'
import type { Metadata } from 'next'
import { importMap } from '../importMap.js'

type Args = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<Record<string, string | string[]>>
}

export const generateMetadata = async (args: Args): Promise<Metadata> =>
  generatePageMetadata({ config: configPromise, ...args })

export default function Page(args: Args) {
  return RootPage({ config: configPromise, importMap, ...args })
}

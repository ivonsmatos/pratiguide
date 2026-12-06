import configPromise from '@payload-config'
import { GRAPHQL_POST, REST_GET } from '@payloadcms/next/routes'

export const GET = REST_GET(configPromise)
export const POST = GRAPHQL_POST(configPromise)

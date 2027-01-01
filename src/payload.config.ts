import path from 'path'
import { fileURLToPath } from 'url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { Ads } from './collections/Ads.ts'
import { AffiliatePerformanceReports } from './collections/AffiliatePerformanceReports.ts'
import { AffiliateProcessingLogs } from './collections/AffiliateProcessingLogs.ts'
import { AffiliateProducts } from './collections/AffiliateProducts.ts'
import { AffiliateProviders } from './collections/AffiliateProviders.ts'
import { Articles } from './collections/Articles.ts'
import { Authors } from './collections/Authors.ts'
import { Categories } from './collections/Categories.ts'
import { ContentAffiliateRelations } from './collections/ContentAffiliateRelations.ts'
import { Glossary } from './collections/Glossary.ts'
import { LeadMagnets } from './collections/LeadMagnets.ts'
import { Media } from './collections/Media.ts'
import { Pages } from './collections/Pages.ts'
import { Redirects } from './collections/Redirects.ts'
import { Subscribers } from './collections/Subscribers.ts'
import { Tags } from './collections/Tags.ts'
import { Tools } from './collections/Tools.ts'
import { Users } from './collections/Users.ts'
import { AffiliateSettings } from './globals/AffiliateSettings.ts'
import { Navigation } from './globals/Navigation.ts'
import { SiteSettings } from './globals/SiteSettings.ts'
import { processArticleAffiliatesTask } from './jobs/processArticleAffiliates.ts'
import { translateArticleTask } from './jobs/translateArticle.ts'
import { migrations } from '../migrations/index.ts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const payloadSecret = process.env.PAYLOAD_SECRET
const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build'
if (
  process.env.NODE_ENV === 'production' &&
  !isBuildPhase &&
  (!payloadSecret || payloadSecret.length < 24 || payloadSecret.includes('change-before-deploy'))
) {
  throw new Error('PAYLOAD_SECRET must be set to a strong secret in production')
}

const dbConnectionString =
  process.env.DATABASE_URI || process.env.DATABASE_URL || process.env.POSTGRES_URL || ''

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      afterDashboard: ['./components/admin/MonetizationDashboard#MonetizationDashboard'],
    },
  },
  collections: [
    Articles,
    Categories,
    Tags,
    Authors,
    Media,
    Pages,
    Glossary,
    Redirects,
    Users,
    Tools,
    Subscribers,
    LeadMagnets,
    Ads,
    AffiliateProducts,
    AffiliateProviders,
    ContentAffiliateRelations,
    AffiliateProcessingLogs,
    AffiliatePerformanceReports,
  ],
  globals: [SiteSettings, Navigation, AffiliateSettings],
  db: postgresAdapter({
    pool: {
      connectionString: dbConnectionString,
      max: process.env.VERCEL ? 5 : 10,
    },
    push: false,
    prodMigrations: migrations,
  }),
  editor: lexicalEditor(),
  localization: {
    locales: [
      { label: 'Português (Brasil)', code: 'pt' },
      { label: 'English', code: 'en' },
      { label: 'Español', code: 'es' },
    ],
    defaultLocale: 'pt',
    fallback: false,
  },
  jobs: {
    tasks: [translateArticleTask, processArticleAffiliatesTask],
    autoRun: process.env.VERCEL ? [] : [{ cron: '*/2 * * * *', limit: 1 }],
    deleteJobOnComplete: true,
  },
  secret: payloadSecret ?? 'development-only-secret-change-before-deploy',
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})

import { revalidatePath } from 'next/cache'
import type { CollectionConfig } from 'payload'
import { isValidOfficialAffiliateUrl } from '../lib/affiliates'

function safeRevalidateAllLocales() {
  try {
    revalidatePath('/pt', 'layout')
    revalidatePath('/en', 'layout')
    revalidatePath('/es', 'layout')
  } catch {
    // Ignored outside Next.js request lifecycle
  }
}

export const AffiliateProducts: CollectionConfig = {
  slug: 'affiliate-products',
  labels: {
    singular: 'Catálogo de Afiliados',
    plural: 'Catálogo de Afiliados',
  },
  admin: {
    group: 'Monetização',
    useAsTitle: 'name',
    defaultColumns: [
      'internalId',
      'name',
      'recommendationType',
      'category',
      'validationStatus',
      'active',
      'priority',
    ],
    description:
      'Catálogo centralizado reutilizável (produtos específicos, pesquisas contextuais e categorias oficiais Amazon). Valide uma vez aqui para reutilizar automaticamente em centenas de artigos.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    afterChange: [
      () => {
        safeRevalidateAllLocales()
      },
    ],
    afterDelete: [
      () => {
        safeRevalidateAllLocales()
      },
    ],
  },
  fields: [
    {
      name: 'provider',
      label: 'Provedor / Marketplace',
      type: 'select',
      required: true,
      defaultValue: 'amazon',
      index: true,
      options: [
        { label: 'Amazon', value: 'amazon' },
        { label: 'AliExpress', value: 'aliexpress' },
        { label: 'Mercado Livre', value: 'mercadolivre' },
      ],
      admin: {
        description:
          'Amazon usa ASIN/URL com tag. AliExpress e Mercado Livre usam somente links oficiais pré-gerados (sem fabricar parâmetros).',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'internalId',
          label: 'Identificador interno',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          admin: { width: '34%' },
        },
        {
          name: 'recommendationType',
          label: 'Tipo de recomendação',
          type: 'select',
          required: true,
          defaultValue: 'search',
          index: true,
          options: [
            { label: 'Tipo A - Produto específico (ASIN)', value: 'product' },
            { label: 'Tipo B - Pesquisa contextual', value: 'search' },
            { label: 'Tipo C - Categoria oficial Amazon', value: 'category' },
          ],
          admin: { width: '33%' },
        },
        {
          name: 'category',
          label: 'Categoria temática',
          type: 'select',
          required: true,
          index: true,
          options: [
            { label: 'Discos rígidos para NAS (CMR)', value: 'nas_hdd' },
            { label: 'SSDs / Cache NVMe', value: 'ssd_nvme' },
            { label: 'Servidores e gabinetes NAS', value: 'nas_enclosure' },
            { label: 'Controladoras RAID / HBA', value: 'raid_controller' },
            { label: 'Nobreaks / UPS', value: 'ups' },
            { label: 'Unidades de backup externo', value: 'backup_drive' },
            { label: 'Redes (Switches, Roteadores, PoE)', value: 'networking' },
            { label: 'Mini PCs para HomeLab', value: 'mini_pc' },
            { label: 'Raspberry Pi e kits SBC', value: 'raspberry_pi' },
            { label: 'Automação residencial local', value: 'smart_home' },
            { label: 'Segurança digital (Chaves FIDO2)', value: 'security_key' },
            { label: 'Energia (Filtros, Medidores, Fontes)', value: 'power_energy' },
            { label: 'Desenvolvimento e tecnologia', value: 'dev_accessories' },
            { label: 'Hardware geral', value: 'hardware_general' },
          ],
          admin: { width: '33%' },
        },
      ],
    },
    {
      name: 'name',
      label: 'Nome ou termo exibido',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'searchTerm',
      label: 'Termo de pesquisa sugerido (opcional)',
      type: 'text',
      localized: true,
      admin: {
        description: 'Usado em recomendações do Tipo B (Pesquisa contextual).',
      },
    },
    {
      name: 'description',
      label: 'Descrição da utilidade',
      type: 'textarea',
      required: true,
      localized: true,
      admin: {
        description: 'Não inclua preços, descontos ou avaliações sem fonte autorizada.',
      },
    },
    {
      name: 'technicalJustification',
      label: 'Justificativa técnica',
      type: 'textarea',
      required: true,
      localized: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'validationStatus',
          label: 'Status de validação',
          type: 'select',
          required: true,
          defaultValue: 'pending_validation',
          index: true,
          options: [
            { label: 'Validado (elegível para exibição)', value: 'validated' },
            { label: 'Pendente de validação', value: 'pending_validation' },
            { label: 'Inválido / Bloqueado', value: 'invalid' },
          ],
          admin: { width: '34%' },
        },
        {
          name: 'linkSource',
          label: 'Fonte do link',
          type: 'select',
          required: true,
          defaultValue: 'official_catalog',
          options: [
            { label: 'SiteStripe oficial', value: 'sitestripe' },
            { label: 'Catálogo oficial Amazon', value: 'official_catalog' },
            { label: 'Amazon Creators API', value: 'creators_api' },
          ],
          admin: { width: '33%' },
        },
        {
          name: 'validatedAt',
          label: 'Data de validação',
          type: 'date',
          admin: { width: '33%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'active',
          label: 'Ativo',
          type: 'checkbox',
          defaultValue: true,
          index: true,
          admin: { width: '25%' },
        },
        {
          name: 'availabilityConfirmed',
          label: 'Disponibilidade confirmada',
          type: 'checkbox',
          defaultValue: true,
          admin: { width: '25%' },
        },
        {
          name: 'priority',
          label: 'Prioridade',
          type: 'number',
          defaultValue: 10,
          admin: { width: '20%' },
        },
        {
          name: 'markets',
          label: 'Mercados habilitados',
          type: 'select',
          hasMany: true,
          required: true,
          defaultValue: ['BR', 'US'],
          options: [
            { label: 'Brasil (Amazon.com.br)', value: 'BR' },
            { label: 'EUA e Internacional (Amazon.com)', value: 'US' },
          ],
          admin: { width: '30%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'asinBR',
          label: 'ASIN Brasil (Tipo A)',
          type: 'text',
          admin: { width: '50%' },
          validate: (val: string | null | undefined) => {
            if (!val) return true
            return /^[A-Z0-9]{10}$/i.test(val.trim()) || 'ASIN deve ter exatamente 10 caracteres alfanuméricos.'
          },
        },
        {
          name: 'asinUS',
          label: 'ASIN EUA/Global (Tipo A)',
          type: 'text',
          admin: { width: '50%' },
          validate: (val: string | null | undefined) => {
            if (!val) return true
            return /^[A-Z0-9]{10}$/i.test(val.trim()) || 'ASIN deve ter exatamente 10 caracteres alfanuméricos.'
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'officialUrlBR',
          label: 'URL oficial (BR)',
          type: 'text',
          admin: { width: '50%' },
          validate: (val: string | null | undefined, { siblingData }: { siblingData?: Record<string, unknown> } = {}) => {
            if (!val) return true
            return (
              isValidOfficialAffiliateUrl(val, 'BR', String(siblingData?.provider ?? 'amazon')) ||
              'Informe uma URL HTTPS oficial do provedor selecionado (Amazon.com.br, AliExpress ou Mercado Livre).'
            )
          },
        },
        {
          name: 'officialUrlUS',
          label: 'URL oficial (US)',
          type: 'text',
          admin: { width: '50%' },
          validate: (val: string | null | undefined, { siblingData }: { siblingData?: Record<string, unknown> } = {}) => {
            if (!val) return true
            return (
              isValidOfficialAffiliateUrl(val, 'US', String(siblingData?.provider ?? 'amazon')) ||
              'Informe uma URL HTTPS oficial do provedor selecionado.'
            )
          },
        },
      ],
    },
    {
      name: 'authorizedImageUrl',
      label: 'URL de imagem autorizada (opcional)',
      type: 'text',
      admin: {
        description:
          'Sem API, deixe vazio ou use apenas ícone/imagem própria licenciada. Nunca copie imagens da Amazon.',
      },
    },
    {
      name: 'relatedTools',
      label: 'Ferramentas relacionadas',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Calculadora NAS / RAID', value: 'nas-raid' },
        { label: 'Calculadora de Consumo de Homelab', value: 'homelab-power' },
        { label: 'Planejador de Backup 3-2-1', value: 'backup-321' },
        { label: 'Dimensionamento de Nobreak (UPS)', value: 'ups-sizing' },
        { label: 'Planejador de Rede Zigbee', value: 'zigbee-mesh' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'relatedCategoriesCsv',
          label: 'Slugs de categorias relacionadas (CSV)',
          type: 'text',
          admin: { width: '34%' },
        },
        {
          name: 'relatedArticleSlugsCsv',
          label: 'Slugs de artigos específicos (CSV)',
          type: 'text',
          admin: { width: '33%' },
        },
        {
          name: 'keywordsCsv',
          label: 'Palavras-chave técnicas para o motor de relevância (CSV)',
          type: 'text',
          admin: { width: '33%' },
        },
      ],
    },
    {
      name: 'productKey',
      label: 'Chave de produto (para agrupar ofertas do mesmo produto)',
      type: 'text',
      index: true,
      admin: {
        description:
          'Opcional. Use GTIN/EAN (ex.: gtin:7891234567890) ou uma chave manual (ex.: pg:roteador-wifi6-ax1500). Ofertas com a MESMA chave aparecem juntas como "Ver na Amazon / Mercado Livre / AliExpress" para o mesmo produto. Deixe vazio para oferta individual.',
      },
    },
    {
      name: 'criteria',
      label: 'Critérios técnicos de recomendação (JSON)',
      type: 'json',
    },
  ],
}

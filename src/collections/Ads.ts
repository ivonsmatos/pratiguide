import { revalidatePath } from 'next/cache'
import type { CollectionConfig } from 'payload'

export const AD_POSITIONS = [
  {
    label: 'A1 - Home: Topo [Desktop: 970x90 / 728x90 / 468x60 | Mobile: 300x100 / 300x50 / 300x200 / 300x250]',
    value: 'home-top',
  },
  {
    label: 'A2 - Home: Entre seções superiores [Desktop: 970x90 / 728x90 / 468x60 | Mobile: 300x100 / 300x50 / 300x200 / 300x250]',
    value: 'home-mid-1',
  },
  {
    label: 'A3 - Sidebar: Retângulo superior [Desktop/Mobile: 300x250 / 336x280 / 250x250 / 200x200]',
    value: 'sidebar-top',
  },
  {
    label: 'A4 - Sidebar: Arranha-céu inferior [Desktop: 300x600 / 160x600 | Mobile: 300x250 / 250x250]',
    value: 'sidebar-bottom',
  },
  {
    label: 'A5 - Artigo: Meio do texto [Desktop: 728x90 / 468x60 / 336x280 / 300x250 | Mobile: 300x250 / 300x200 / 300x100 / 250x250]',
    value: 'article-in-content',
  },
  {
    label: 'A6 - Home: Entre blocos de editorias [Desktop: 970x90 / 728x90 / 468x60 | Mobile: 300x100 / 300x50 / 300x200 / 300x250]',
    value: 'home-mid-2',
  },
  {
    label: 'A7 - Home: Seção inferior [Desktop: 970x90 / 728x90 / 468x60 | Mobile: 300x100 / 300x50 / 300x200 / 300x250]',
    value: 'home-bottom',
  },
  {
    label: 'A8 - Artigo: Final do texto [Desktop: 728x90 / 468x60 / 336x280 / 300x250 | Mobile: 300x250 / 300x200 / 300x100 / 250x250]',
    value: 'article-end',
  },
] as const

export type AdPosition = (typeof AD_POSITIONS)[number]['value']

function safeRevalidateAllLocales() {
  try {
    revalidatePath('/pt', 'layout')
    revalidatePath('/en', 'layout')
    revalidatePath('/es', 'layout')
  } catch {
    // Ignored outside Next.js request lifecycle (e.g. CLI scripts)
  }
}

export const Ads: CollectionConfig = {
  slug: 'ads',
  labels: {
    singular: 'Publicidade',
    plural: 'Publicidades',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'position', 'locale', 'active', 'startsAt', 'endsAt', 'priority'],
    description:
      'Gerencie banners e códigos de publicidade por posição, com data automática de entrada e saída. Espaços sem anúncio ativo ficam 100% invisíveis no site.',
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
      name: 'name',
      label: 'Nome da campanha / anúncio',
      type: 'text',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'position',
          label: 'Posição no site',
          type: 'select',
          required: true,
          index: true,
          options: AD_POSITIONS.map((p) => ({ label: p.label, value: p.value })),
          admin: {
            width: '50%',
          },
        },
        {
          name: 'locale',
          label: 'Idioma de exibição',
          type: 'select',
          required: true,
          defaultValue: 'all',
          index: true,
          options: [
            { label: 'Todos os idiomas (PT / EN / ES)', value: 'all' },
            { label: 'Somente Português (PT)', value: 'pt' },
            { label: 'Somente English (EN)', value: 'en' },
            { label: 'Somente Español (ES)', value: 'es' },
          ],
          admin: {
            width: '30%',
          },
        },
        {
          name: 'priority',
          label: 'Prioridade',
          type: 'number',
          defaultValue: 10,
          admin: {
            width: '20%',
            description: 'Maior número vence se houver 2 anúncios ativos na mesma posição.',
          },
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
          admin: {
            width: '20%',
          },
        },
        {
          name: 'startsAt',
          label: 'Data e hora de entrada (início)',
          type: 'date',
          required: true,
          index: true,
          admin: {
            width: '40%',
            date: {
              pickerAppearance: 'dayAndTime',
            },
            description: 'O anúncio só aparece a partir desta data e hora.',
          },
        },
        {
          name: 'endsAt',
          label: 'Data e hora de saída automática (fim)',
          type: 'date',
          index: true,
          admin: {
            width: '40%',
            date: {
              pickerAppearance: 'dayAndTime',
            },
            description: 'Opcional. Após este horário, o anúncio sai automaticamente do ar.',
          },
        },
      ],
    },
    {
      name: 'creativeType',
      label: 'Tipo de conteúdo publicitário',
      type: 'select',
      required: true,
      defaultValue: 'image',
      options: [
        { label: 'Banner com imagem e link', value: 'image' },
        { label: 'Código HTML / AdSense / Embed', value: 'html' },
      ],
    },
    {
      name: 'desktopImage',
      label: 'Imagem do banner (Desktop)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) => siblingData?.creativeType !== 'html',
        description: 'Tamanhos IAB Desktop suportados: 970x90, 728x90, 468x60, 300x250, 336x280, 300x600, 160x600, 250x250, 200x200.',
      },
    },
    {
      name: 'mobileImage',
      label: 'Imagem do banner (Mobile <= 767px - opcional)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) => siblingData?.creativeType !== 'html',
        description: 'Tamanhos IAB Mobile suportados: 300x200, 300x100, 300x50, 300x250, 250x250, 200x200. Se vazio, usa a imagem desktop.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'imageUrl',
          label: 'URL direta da imagem Desktop (opcional)',
          type: 'text',
          admin: {
            width: '50%',
            condition: (_, siblingData) => siblingData?.creativeType !== 'html',
          },
        },
        {
          name: 'mobileImageUrl',
          label: 'URL direta da imagem Mobile (opcional)',
          type: 'text',
          admin: {
            width: '50%',
            condition: (_, siblingData) => siblingData?.creativeType !== 'html',
            description: 'Ex.: /ads/banner-300x100.png ou /ads/banner-300x250.png',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'linkUrl',
          label: 'Link de destino (URL)',
          type: 'text',
          admin: {
            width: '65%',
            condition: (_, siblingData) => siblingData?.creativeType !== 'html',
            description: 'Ex.: https://anunciante.com.br/?utm_source=pratiguide',
          },
        },
        {
          name: 'altText',
          label: 'Texto alternativo (ALT)',
          type: 'text',
          admin: {
            width: '35%',
            condition: (_, siblingData) => siblingData?.creativeType !== 'html',
          },
        },
      ],
    },
    {
      name: 'htmlCode',
      label: 'Código HTML / AdSense / Embed',
      type: 'textarea',
      admin: {
        condition: (_, siblingData) => siblingData?.creativeType === 'html',
        description: 'Cole aqui o código HTML do anúncio ou bloco de afiliado.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'openInNewTab',
          label: 'Abrir link em nova aba',
          type: 'checkbox',
          defaultValue: true,
          admin: {
            width: '50%',
            condition: (_, siblingData) => siblingData?.creativeType !== 'html',
          },
        },
        {
          name: 'showLabel',
          label: 'Exibir rótulo "PUBLICIDADE"',
          type: 'checkbox',
          defaultValue: true,
          admin: {
            width: '50%',
          },
        },
      ],
    },
  ],
}

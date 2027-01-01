import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access/roles.ts'

export const AffiliateSettings: GlobalConfig = {
  slug: 'affiliate-settings',
  label: 'Configurações de Monetização',
  admin: {
    group: 'Monetização',
    description:
      'Controle central de publicação automática, limiares de relevância (0-100), pausa de processamento e limites de recomendações por conteúdo.',
  },
  access: {
    read: () => true,
    update: isAdmin,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'enabled',
          label: 'Monetização Amazon ativa',
          type: 'checkbox',
          defaultValue: true,
          admin: { width: '33%' },
        },
        {
          name: 'autoPublishEnabled',
          label: 'Publicação automática habilitada (85-100)',
          type: 'checkbox',
          defaultValue: true,
          admin: { width: '33%' },
        },
        {
          name: 'processingPaused',
          label: 'Pausar processamento em lote',
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '34%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'autoPublishMinScore',
          label: 'Nota mínima para associação automática',
          type: 'number',
          defaultValue: 85,
          min: 50,
          max: 100,
          admin: { width: '33%' },
        },
        {
          name: 'reviewMinScore',
          label: 'Nota mínima para enviar à revisão',
          type: 'number',
          defaultValue: 70,
          min: 30,
          max: 99,
          admin: { width: '33%' },
        },
        {
          name: 'maxRecommendationsPerArticle',
          label: 'Máximo de recomendações por artigo',
          type: 'number',
          defaultValue: 3,
          min: 1,
          max: 8,
          admin: { width: '34%' },
        },
      ],
    },
    {
      name: 'disabledCategoriesCsv',
      label: 'Categorias desativadas para monetização (slugs separados por vírgula)',
      type: 'text',
      defaultValue: 'genealogia-historia-da-familia, meliponicultura-abelhas-sem-ferrao',
    },
    {
      name: 'enabledGlobalMarketsCsv',
      label: 'Países confirmados no Amazon Global Earning / OneLink (códigos ISO)',
      type: 'text',
      defaultValue: 'US',
    },
  ],
}

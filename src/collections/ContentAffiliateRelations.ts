import type { CollectionConfig } from 'payload'
import { isAdminOrEditor } from '../access/roles.ts'

export const ContentAffiliateRelations: CollectionConfig = {
  slug: 'content-affiliate-relations',
  labels: {
    singular: 'Vínculo de Monetização',
    plural: 'Vínculos de Monetização',
  },
  admin: {
    group: 'Monetização',
    useAsTitle: 'relationKey',
    defaultColumns: [
      'relationKey',
      'contentType',
      'productInternalId',
      'relevanceScore',
      'status',
      'placement',
      'updatedAt',
    ],
    description:
      'Associações entre artigos/ferramentas e itens do catálogo de afiliados (compartilhadas entre traduções PT/EN/ES para evitar duplicação).',
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  fields: [
    {
      name: 'relationKey',
      label: 'Chave única (conteúdo + produto)',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'contentType',
          label: 'Tipo de conteúdo',
          type: 'select',
          required: true,
          defaultValue: 'article',
          options: [
            { label: 'Artigo', value: 'article' },
            { label: 'Ferramenta / Calculadora', value: 'tool' },
          ],
          admin: { width: '33%' },
        },
        {
          name: 'contentId',
          label: 'ID do conteúdo',
          type: 'text',
          required: true,
          index: true,
          admin: { width: '33%' },
        },
        {
          name: 'contentSlug',
          label: 'Slug principal',
          type: 'text',
          index: true,
          admin: { width: '34%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'productInternalId',
          label: 'ID interno da recomendação',
          type: 'text',
          required: true,
          index: true,
          admin: { width: '40%' },
        },
        {
          name: 'recommendationType',
          label: 'Tipo de recomendação',
          type: 'select',
          required: true,
          defaultValue: 'search',
          options: [
            { label: 'Produto', value: 'product' },
            { label: 'Pesquisa', value: 'search' },
            { label: 'Categoria', value: 'category' },
          ],
          admin: { width: '30%' },
        },
        {
          name: 'relevanceScore',
          label: 'Pontuação de relevância (0-100)',
          type: 'number',
          required: true,
          min: 0,
          max: 100,
          admin: { width: '30%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          label: 'Status da associação',
          type: 'select',
          required: true,
          defaultValue: 'pending_review',
          index: true,
          options: [
            { label: 'Publicado automaticamente (85-100)', value: 'auto_published' },
            { label: 'Aguardando revisão (70-84)', value: 'pending_review' },
            { label: 'Aprovado manualmente', value: 'manual_approved' },
            { label: 'Descartado / Desativado', value: 'disabled' },
          ],
          admin: { width: '40%' },
        },
        {
          name: 'placement',
          label: 'Posição de exibição',
          type: 'select',
          required: true,
          defaultValue: 'post-content',
          options: [
            { label: 'Bloco após conteúdo', value: 'post-content' },
            { label: 'Bloco de pesquisas sugeridas', value: 'suggested-searches' },
            { label: 'Dentro do texto', value: 'in-content' },
            { label: 'Após resultado da ferramenta', value: 'tool-result' },
          ],
          admin: { width: '30%' },
        },
        {
          name: 'batchId',
          label: 'ID do lote (para rollback)',
          type: 'text',
          index: true,
          admin: { width: '30%' },
        },
      ],
    },
    {
      name: 'matchedSignals',
      label: 'Sinais técnicos detectados',
      type: 'json',
    },
  ],
}

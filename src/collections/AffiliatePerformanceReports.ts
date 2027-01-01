import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminOrEditor } from '../access/roles.ts'

export const AffiliatePerformanceReports: CollectionConfig = {
  slug: 'affiliate-performance-reports',
  labels: {
    singular: 'Relatório Financeiro',
    plural: 'Relatórios Financeiros',
  },
  admin: {
    group: 'Monetização',
    useAsTitle: 'dedupeKey',
    defaultColumns: [
      'reportDate',
      'partner',
      'marketplace',
      'trackingId',
      'clicks',
      'orders',
      'commissions',
      'currency',
    ],
    description:
      'Conciliação de relatórios oficiais importados dos programas de afiliados (Amazon e futuros parceiros). Nunca inventa vendas nem atribui vendas artificialmente a artigos.',
  },
  access: {
    read: isAdminOrEditor,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'dedupeKey',
      label: 'Chave de deduplicação',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Formato: partner:marketplace:trackingId:YYYY-MM-DD' },
    },
    {
      type: 'row',
      fields: [
        { name: 'reportDate', label: 'Data do relatório', type: 'date', required: true, index: true, admin: { width: '20%' } },
        { name: 'partner', label: 'Parceiro', type: 'text', required: true, defaultValue: 'amazon', index: true, admin: { width: '20%' } },
        { name: 'marketplace', label: 'Marketplace', type: 'text', required: true, index: true, admin: { width: '20%' } },
        { name: 'trackingId', label: 'Tracking ID', type: 'text', required: true, index: true, admin: { width: '20%' } },
        { name: 'transactionId', label: 'ID da transação', type: 'text', index: true, admin: { width: '20%', description: 'Opcional. Distingue transações diferentes no mesmo dia.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'currency', label: 'Moeda', type: 'text', required: true, defaultValue: 'BRL', admin: { width: '20%' } },
        { name: 'clicks', label: 'Cliques', type: 'number', defaultValue: 0, admin: { width: '20%' } },
        { name: 'orders', label: 'Pedidos', type: 'number', defaultValue: 0, admin: { width: '20%' } },
        { name: 'itemsShipped', label: 'Produtos enviados', type: 'number', defaultValue: 0, admin: { width: '20%' } },
        { name: 'itemsReturned', label: 'Produtos devolvidos', type: 'number', defaultValue: 0, admin: { width: '20%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'commissions', label: 'Comissões confirmadas', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'adjustments', label: 'Ajustes', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'fxRate', label: 'Taxa de câmbio (para BRL)', type: 'number', admin: { width: '25%' } },
        { name: 'commissionsBRL', label: 'Comissões convertidas (BRL)', type: 'number', admin: { width: '25%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'commissionsEstimated', label: 'Comissões estimadas', type: 'number', admin: { width: '25%', description: 'Deixe vazio se indisponível (não usar 0 como indisponível).' } },
        { name: 'commissionsApproved', label: 'Comissões aprovadas', type: 'number', admin: { width: '25%' } },
        { name: 'commissionsCancelled', label: 'Comissões canceladas', type: 'number', admin: { width: '25%' } },
        { name: 'commissionsPaid', label: 'Comissões pagas', type: 'number', admin: { width: '25%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'paymentDate', label: 'Data de pagamento', type: 'date', admin: { width: '50%' } },
        { name: 'paymentStatus', label: 'Status de pagamento', type: 'select', admin: { width: '50%' }, options: [
          { label: 'Estimado', value: 'estimated' },
          { label: 'Aprovado', value: 'approved' },
          { label: 'Cancelado', value: 'cancelled' },
          { label: 'Pago', value: 'paid' },
        ] },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'fxSource', label: 'Fonte da taxa de câmbio', type: 'text', admin: { width: '34%' } },
        { name: 'fxDate', label: 'Data da taxa de câmbio', type: 'date', admin: { width: '33%' } },
        { name: 'sourceFile', label: 'Arquivo oficial importado', type: 'text', admin: { width: '33%' } },
      ],
    },
  ],
}

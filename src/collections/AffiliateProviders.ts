import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminOrEditor } from '../access/roles.ts'

export const AffiliateProviders: CollectionConfig = {
  slug: 'affiliate-providers',
  labels: {
    singular: 'Parceiro Comercial',
    plural: 'Parceiros Comerciais',
  },
  admin: {
    group: 'Monetização',
    useAsTitle: 'name',
    defaultColumns: ['providerId', 'name', 'status', 'apiEnabled', 'updatedAt'],
    description:
      'Registro central de programas de afiliados (Amazon ativo; demais parceiros preparados e inativos até autorização e credenciais).',
  },
  access: {
    read: isAdminOrEditor,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'providerId',
          label: 'Identificador do parceiro',
          type: 'select',
          required: true,
          unique: true,
          index: true,
          options: [
            { label: 'Amazon Associates', value: 'amazon' },
            { label: 'Mercado Livre', value: 'mercadolivre' },
            { label: 'AliExpress', value: 'aliexpress' },
            { label: 'Shopee', value: 'shopee' },
            { label: 'Awin', value: 'awin' },
            { label: 'Impact', value: 'impact' },
            { label: 'CJ Affiliate', value: 'cj_affiliate' },
            { label: 'Hospedagem (Direto)', value: 'hosting_direct' },
            { label: 'VPN (Direto)', value: 'vpn_direct' },
            { label: 'SaaS / Software', value: 'saas_direct' },
            { label: 'Cursos / Digitais', value: 'digital_courses' },
            { label: 'Parceiro Direto', value: 'direct_partner' },
          ],
          admin: { width: '34%' },
        },
        { name: 'name', label: 'Nome de exibição', type: 'text', required: true, admin: { width: '33%' } },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'inactive',
          options: [
            { label: 'Ativo', value: 'active' },
            { label: 'Inativo', value: 'inactive' },
            { label: 'Planejado (aguardando aprovação)', value: 'planned' },
          ],
          admin: { width: '33%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'allowedDomainsCsv', label: 'Domínios permitidos (CSV)', type: 'text', admin: { width: '50%' } },
        { name: 'supportedMarketsCsv', label: 'Mercados suportados (CSV)', type: 'text', admin: { width: '25%' } },
        { name: 'apiEnabled', label: 'API oficial ativa', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
      ],
    },
    { name: 'notes', label: 'Observações comerciais / compliance', type: 'textarea' },
  ],
}

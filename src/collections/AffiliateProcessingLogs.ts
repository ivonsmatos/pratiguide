import type { CollectionConfig } from 'payload'
import { isAdminOrEditor } from '../access/roles.ts'

export const AffiliateProcessingLogs: CollectionConfig = {
  slug: 'affiliate-processing-logs',
  labels: {
    singular: 'Log de Processamento',
    plural: 'Logs de Processamento',
  },
  admin: {
    group: 'Monetização',
    useAsTitle: 'batchId',
    defaultColumns: [
      'batchId',
      'mode',
      'status',
      'articlesAnalyzed',
      'articlesMonetized',
      'pendingCount',
      'createdAt',
    ],
    description:
      'Histórico de execuções automáticas e em lote da análise comercial, checkpoints e rollbacks.',
  },
  access: {
    read: isAdminOrEditor,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'batchId', label: 'ID do lote', type: 'text', required: true, unique: true, index: true, admin: { width: '40%' } },
        {
          name: 'mode',
          label: 'Modo de execução',
          type: 'select',
          required: true,
          defaultValue: 'dry_run',
          options: [
            { label: 'Simulação (Dry Run)', value: 'dry_run' },
            { label: 'Processamento em lote', value: 'batch_apply' },
            { label: 'Artigo novo (automático)', value: 'single_article' },
            { label: 'Rollback', value: 'rollback' },
          ],
          admin: { width: '30%' },
        },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'completed',
          options: [
            { label: 'Em andamento', value: 'running' },
            { label: 'Concluído', value: 'completed' },
            { label: 'Pausado', value: 'paused' },
            { label: 'Revertido (Rollback)', value: 'rolled_back' },
            { label: 'Erro', value: 'failed' },
          ],
          admin: { width: '30%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'articlesAnalyzed', label: 'Artigos analisados', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'articlesMonetized', label: 'Artigos monetizados', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'pendingCount', label: 'Recomendações pendentes', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'errorCount', label: 'Erros', type: 'number', defaultValue: 0, admin: { width: '25%' } },
      ],
    },
    { name: 'checkpointCursor', label: 'Checkpoint de retomada', type: 'text' },
    { name: 'summary', label: 'Resumo técnico (JSON)', type: 'json' },
  ],
}

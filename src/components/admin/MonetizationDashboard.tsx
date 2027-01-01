'use client'

import { useCallback, useEffect, useState } from 'react'

type MonetizationData = {
  kpis: {
    publishedArticles: number
    monetizedArticles: number
    coveragePct: number
    activeRelations: number
    pendingRelations: number
    discardedRelations: number
    catalogProducts: number
    unavailableProducts: number
    impressions: number | null
    clicks: number | null
    ctr: number | null
    confirmedOrders: number | null
    confirmedCommissionsBRL: number | null
    epc: number | null
    rpm: number | null
    hasRealFinanceData: boolean
  }
  providers: Array<{ id: string; name: string; status: string }>
  offersByProvider?: Record<string, number>
  relationsByProvider?: Record<string, number>
  activeProviders?: Array<{ id: string; name: string }>
  pendingReviewItems: Array<{
    id: string | number
    contentSlug?: string
    productInternalId: string
    recommendationType: string
    relevanceScore: number
  }>
}

export function MonetizationDashboard() {
  const [data, setData] = useState<MonetizationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [statusMsg, setStatusMsg] = useState<string>('')
  const [csvText, setCsvText] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/monetization', { credentials: 'include' })
      if (res.ok) {
        setData(await res.json())
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleAction = async (action: 'approve_relation' | 'reject_relation', id: string | number) => {
    const res = await fetch('/api/admin/monetization', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id }),
    })
    if (res.ok) {
      setStatusMsg(action === 'approve_relation' ? 'Recomendação aprovada.' : 'Recomendação descartada.')
      void loadData()
    }
  }

  const handleCsvImport = async () => {
    if (!csvText.trim()) return
    const res = await fetch('/api/admin/monetization', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'import_finance_csv', csv: csvText, sourceFile: 'admin-paste.csv' }),
    })
    const json = await res.json().catch(() => ({}))
    if (res.ok) {
      setStatusMsg(`Relatório importado: ${json.created ?? 0} novos, ${json.updated ?? 0} atualizados.`)
      setCsvText('')
      void loadData()
    } else {
      setStatusMsg(json.error || 'Erro ao importar CSV.')
    }
  }

  if (loading && !data) {
    return (
      <section style={{ marginTop: 28, padding: 20, border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
        <strong>Monetização PratiGuide</strong>: carregando indicadores...
      </section>
    )
  }

  if (!data) return null

  const { kpis } = data
  const fmtOrUnavailable = (val: number | null, suffix = '') =>
    val === null ? 'Indisponível' : `${val}${suffix}`

  return (
    <section
      style={{
        marginTop: 28,
        padding: 20,
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: 8,
        background: 'var(--theme-elevation-50)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Dashboard de Monetização</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.8 }}>
            Cobertura editorial, recomendações pendentes, parceiros e conciliação financeira oficial.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <a
            href="/api/admin/monetization?format=csv"
            style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--theme-elevation-250)', textDecoration: 'none', fontSize: 13 }}
          >
            Exportar CSV
          </a>
          <button
            type="button"
            onClick={() => void loadData()}
            style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--theme-elevation-250)', cursor: 'pointer', fontSize: 13 }}
          >
            Atualizar
          </button>
        </div>
      </div>

      {statusMsg ? (
        <p style={{ margin: '0 0 12px', padding: '8px 12px', borderRadius: 6, background: 'var(--theme-elevation-100)', fontSize: 13 }}>
          {statusMsg}
        </p>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10, marginBottom: 18 }}>
        {[
          ['Artigos publicados', String(kpis.publishedArticles)],
          ['Artigos monetizados', `${kpis.monetizedArticles} (${kpis.coveragePct}%)`],
          ['Recomendações ativas', String(kpis.activeRelations)],
          ['Pendentes de revisão', String(kpis.pendingRelations)],
          ['Descartadas', String(kpis.discardedRelations)],
          ['Catálogo / Indisponíveis', `${kpis.catalogProducts} / ${kpis.unavailableProducts}`],
          ['Cliques (relatório oficial)', fmtOrUnavailable(kpis.clicks)],
          ['Pedidos confirmados', fmtOrUnavailable(kpis.confirmedOrders)],
          ['Comissões (BRL)', kpis.confirmedCommissionsBRL === null ? 'Indisponível' : `R$ ${kpis.confirmedCommissionsBRL.toFixed(2)}`],
          ['EPC / RPM', `${fmtOrUnavailable(kpis.epc)} / ${fmtOrUnavailable(kpis.rpm)}`],
        ].map(([label, value]) => (
          <div
            key={label}
            style={{ padding: 12, borderRadius: 6, border: '1px solid var(--theme-elevation-150)', background: 'var(--theme-bg)' }}
          >
            <div style={{ fontSize: 11.5, opacity: 0.75 }}>{label}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 4 }}>{value}</div>
          </div>
        ))}
      </div>

      {!kpis.hasRealFinanceData ? (
        <p style={{ fontSize: 12.5, opacity: 0.85, marginBottom: 16 }}>
          Indicadores financeiros (vendas, comissões, EPC e RPM) exibem &ldquo;Indisponível&rdquo; até que um relatório oficial da Amazon seja importado abaixo.
        </p>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 18 }}>
        <ProviderBreakdown title="Ofertas por provedor (catálogo)" data={data.offersByProvider} />
        <ProviderBreakdown title="Recomendações ativas por provedor" data={data.relationsByProvider} />
      </div>
      {data.activeProviders?.length ? (
        <p style={{ fontSize: 12.5, opacity: 0.85, marginBottom: 16 }}>
          Provedores ativos: {data.activeProviders.map((p) => p.name).join(', ')}.
        </p>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div>
          <h3 style={{ margin: '0 0 8px', fontSize: '0.98rem' }}>
            Fila de revisão manual (70-84 pontos)
          </h3>
          {data.pendingReviewItems.length === 0 ? (
            <p style={{ fontSize: 13, opacity: 0.75 }}>Nenhuma recomendação aguardando revisão.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.pendingReviewItems.slice(0, 8).map((item) => (
                <li
                  key={String(item.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--theme-elevation-150)',
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <strong>{item.productInternalId}</strong> ({item.relevanceScore} pts)
                    <div style={{ opacity: 0.75 }}>{item.contentSlug}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => void handleAction('approve_relation', item.id)} style={{ cursor: 'pointer', padding: '4px 8px' }}>
                      Aprovar
                    </button>
                    <button type="button" onClick={() => void handleAction('reject_relation', item.id)} style={{ cursor: 'pointer', padding: '4px 8px' }}>
                      Rejeitar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 style={{ margin: '0 0 8px', fontSize: '0.98rem' }}>
            Importar relatório financeiro oficial (CSV)
          </h3>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="date,partner,marketplace,tracking_id,currency,clicks,orders,items_shipped,items_returned,commissions,adjustments,fx_rate,fx_source,fx_date"
            style={{ width: '100%', fontSize: 12, fontFamily: 'monospace', padding: 8, marginBottom: 8 }}
          />
          <button
            type="button"
            onClick={() => void handleCsvImport()}
            style={{ padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}
          >
            Importar CSV oficial
          </button>
        </div>
      </div>
    </section>
  )
}

const PROVIDER_LABELS: Record<string, string> = {
  amazon: 'Amazon',
  aliexpress: 'AliExpress',
  mercadolivre: 'Mercado Livre',
}
const PROVIDER_COLORS: Record<string, string> = {
  amazon: '#ff9900',
  aliexpress: '#e62e04',
  mercadolivre: '#ffe600',
}

function ProviderBreakdown({ title, data }: { title: string; data?: Record<string, number> }) {
  const entries = Object.entries(data ?? {}).sort((a, b) => b[1] - a[1])
  const total = entries.reduce((s, [, v]) => s + v, 0)
  return (
    <div>
      <h3 style={{ margin: '0 0 8px', fontSize: '0.98rem' }}>{title}</h3>
      {total === 0 ? (
        <p style={{ fontSize: 13, opacity: 0.75 }}>Indisponível</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {entries.map(([provider, count]) => (
            <div key={provider} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <span style={{ width: 92, flexShrink: 0 }}>{PROVIDER_LABELS[provider] ?? provider}</span>
              <div style={{ flex: 1, background: 'var(--theme-elevation-100)', borderRadius: 4, overflow: 'hidden', height: 16 }}>
                <div
                  style={{
                    width: `${Math.round((count / total) * 100)}%`,
                    minWidth: 2,
                    height: '100%',
                    background: PROVIDER_COLORS[provider] ?? 'var(--theme-elevation-400)',
                  }}
                />
              </div>
              <span style={{ width: 36, textAlign: 'right', fontWeight: 700 }}>{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MonetizationDashboard

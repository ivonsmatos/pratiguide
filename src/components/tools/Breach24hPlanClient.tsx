'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import {
  buildBreach24hPlan,
  type BreachLeakType,
  type BreachTimeWindow,
} from '@/lib/toolsMath'

const LEAK_OPTIONS: Array<{
  id: BreachLeakType
  label: Record<Locale, string>
  hint: Record<Locale, string>
}> = [
  {
    id: 'password',
    label: { pt: 'Senha de algum site/serviço', en: 'Password from a site/service', es: 'Contraseña de un sitio/servicio' },
    hint: { pt: 'Vazamento de base de dados ou alerta do navegador', en: 'Database leak or browser breach alert', es: 'Filtración o alerta del navegador' },
  },
  {
    id: 'email_account',
    label: { pt: 'Acesso ao e-mail principal', en: 'Primary email account access', es: 'Acceso al correo principal' },
    hint: { pt: 'Gmail, Outlook ou e-mail usado para recuperar contas', en: 'Gmail, Outlook or recovery email', es: 'Gmail, Outlook o correo de recuperación' },
  },
  {
    id: 'card_bank',
    label: { pt: 'Cartão ou dados bancários', en: 'Credit/debit card or banking', es: 'Tarjeta o datos bancarios' },
    hint: { pt: 'Compra não reconhecida, golpe Pix ou cartão clonado', en: 'Unknown charge, phishing or cloned card', es: 'Cargo desconocido o tarjeta clonada' },
  },
  {
    id: 'cpf_id',
    label: { pt: 'CPF / RG / documento pessoal', en: 'Government ID / SSN / tax ID', es: 'DNI / documento de identidad' },
    hint: { pt: 'Foto de documento enviada ou vazamento cadastral', en: 'ID scan leaked or exposed in breach', es: 'Foto de documento o fuga de registro' },
  },
  {
    id: 'phone_sim',
    label: { pt: 'Celular roubado ou suspeita de SIM swap', en: 'Stolen phone or SIM swap risk', es: 'Teléfono robado o riesgo de SIM swap' },
    hint: { pt: 'Linha ficou sem sinal do nada ou aparelho levado', en: 'Sudden loss of signal or stolen handset', es: 'Pérdida repentina de señal o robo' },
  },
  {
    id: 'social_whatsapp',
    label: { pt: 'WhatsApp ou rede social invadida', en: 'WhatsApp or social account hijacked', es: 'WhatsApp o red social comprometida' },
    hint: { pt: 'Mensagens pedindo dinheiro ou sessão desconhecida', en: 'Scam messages sent to your contacts', es: 'Mensajes pidiendo dinero a contactos' },
  },
]

const WINDOW_LABELS: Record<BreachTimeWindow, Record<Locale, string>> = {
  '15min': { pt: 'Primeiros 15 minutos (Emergência)', en: 'First 15 minutes (Emergency)', es: 'Primeros 15 minutos (Emergencia)' },
  '2h': { pt: 'Primeiras 2 horas (Contenção)', en: 'First 2 hours (Containment)', es: 'Primeras 2 horas (Contención)' },
  '24h': { pt: 'Primeiras 24 horas (Proteção formal)', en: 'First 24 hours (Formal protection)', es: 'Primeras 24 horas (Protección formal)' },
  '7d': { pt: 'Próximos 7 a 30 dias (Monitoramento)', en: 'Next 7 to 30 days (Monitoring)', es: 'Próximos 7 a 30 días (Monitoreo)' },
}

export function Breach24hPlanClient({ locale }: { locale: Locale }) {
  const [selected, setSelected] = useState<BreachLeakType[]>(['password', 'email_account'])
  const [doneIds, setDoneIds] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const plan = useMemo(() => buildBreach24hPlan(selected), [selected])

  const toggleLeak = (id: BreachLeakType) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleDone = (stepId: string) => {
    setDoneIds((prev) => (prev.includes(stepId) ? prev.filter((x) => x !== stepId) : [...prev, stepId]))
  }

  const completedCount = plan.steps.filter((s) => doneIds.includes(s.id)).length
  const progressPct = plan.steps.length ? Math.round((completedCount / plan.steps.length) * 100) : 0

  const severityLabel =
    plan.severity === 'critical'
      ? locale === 'en'
        ? 'Critical urgency'
        : locale === 'es'
          ? 'Urgencia crítica'
          : 'Urgência crítica'
      : plan.severity === 'high'
        ? locale === 'en'
          ? 'High priority'
          : locale === 'es'
            ? 'Prioridad alta'
            : 'Prioridade alta'
        : plan.severity === 'moderate'
          ? locale === 'en'
            ? 'Moderate priority'
            : locale === 'es'
              ? 'Prioridad moderada'
              : 'Prioridade moderada'
          : locale === 'en'
            ? 'Select at least 1 item'
            : locale === 'es'
              ? 'Seleccione al menos 1 ítem'
              : 'Marque ao menos 1 item'

  const summaryText = useMemo(() => {
    const header =
      locale === 'en'
        ? 'PratiGuide 24h Data Breach Action Plan:'
        : locale === 'es'
          ? 'Plan de Acción 24h PratiGuide tras Filtración:'
          : 'Plano de Ação 24h PratiGuide após Vazamento:'
    const lines = [header]
    for (const w of ['15min', '2h', '24h', '7d'] as BreachTimeWindow[]) {
      const group = plan.steps.filter((s) => s.window === w)
      if (!group.length) continue
      lines.push('', `[${WINDOW_LABELS[w][locale]}]`)
      for (const s of group) {
        const mark = doneIds.includes(s.id) ? '[x]' : '[ ]'
        lines.push(`${mark} ${s.title[locale]}: ${s.detail[locale]}`)
      }
    }
    return lines.join('\n')
  }, [plan, doneIds, locale])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      <div className="pg-tool-workspace">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en'
              ? '1. What was exposed or compromised?'
              : locale === 'es'
                ? '1. ¿Qué datos o cuentas se vieron afectados?'
                : '1. O que vazou ou foi comprometido?'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Everything stays in your browser. Check all items that apply to generate an ordered response plan.'
              : locale === 'es'
                ? 'Todo ocurre en su navegador. Marque todo lo afectado para generar un plan ordenado.'
                : 'Nada é enviado para servidores. Marque tudo o que foi afetado para montar seu roteiro em ordem de prioridade.'}
          </p>

          <div style={{ display: 'grid', gap: 10 }}>
            {LEAK_OPTIONS.map((opt) => {
              const active = selected.includes(opt.id)
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleLeak(opt.id)}
                  className={active ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                  style={{ textAlign: 'left', padding: '12px 14px', display: 'grid', gap: 2 }}
                >
                  <span style={{ fontWeight: 700 }}>
                    {active ? '✓ ' : '+ '}
                    {opt.label[locale]}
                  </span>
                  <span style={{ fontSize: '0.8rem', opacity: 0.85 }}>{opt.hint[locale]}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en'
              ? '2. Your prioritized 24h response'
              : locale === 'es'
                ? '2. Su hoja de ruta priorizada'
                : '2. Resumo do seu plano de contenção'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Follow the time windows from top to bottom and check off each action as you complete it.'
              : locale === 'es'
                ? 'Siga las ventanas de tiempo de arriba hacia abajo y marque cada paso completado.'
                : 'Execute de cima para baixo respeitando as janelas de tempo e marque o que já concluiu.'}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Severity' : locale === 'es' ? 'Nivel de urgencia' : 'Nível de urgência'}
              </span>
              <span className="pg-kpi-value" style={{ fontSize: '1.2rem' }}>
                {severityLabel}
              </span>
              <span className="pg-kpi-sub">
                {plan.steps.length} {locale === 'en' ? 'actions generated' : locale === 'es' ? 'acciones generadas' : 'ações no roteiro'}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Progress' : locale === 'es' ? 'Progreso' : 'Progresso'}
              </span>
              <span className="pg-kpi-value">{progressPct}%</span>
              <span className="pg-kpi-sub">
                {completedCount} / {plan.steps.length}
              </span>
            </div>
          </div>

          <div className="pg-actions-row">
            <button type="button" onClick={handleCopy} className="pg-btn-teal" disabled={plan.steps.length === 0}>
              {copied
                ? locale === 'en'
                  ? 'Plan copied'
                  : locale === 'es'
                    ? 'Plan copiado'
                    : 'Plano copiado'
                : locale === 'en'
                  ? 'Copy action plan'
                  : locale === 'es'
                    ? 'Copiar plan'
                    : 'Copiar roteiro'}
            </button>
            <button type="button" onClick={() => window.print()} className="pg-btn-ghost">
              {locale === 'en' ? 'Print / Save PDF' : locale === 'es' ? 'Imprimir / PDF' : 'Imprimir / Salvar PDF'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en'
            ? 'Step-by-step timeline'
            : locale === 'es'
              ? 'Cronograma paso a paso'
              : 'Roteiro passo a passo por janela de tempo'}
        </h2>

        {plan.steps.length === 0 ? (
          <p className="pg-tool-card-sub" style={{ marginBottom: 0 }}>
            {locale === 'en'
              ? 'Select at least one exposed item above to build your timeline.'
              : locale === 'es'
                ? 'Seleccione al menos un elemento arriba para generar su plan.'
                : 'Marque ao menos um tipo de vazamento acima para gerar o roteiro.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 18 }}>
            {(['15min', '2h', '24h', '7d'] as BreachTimeWindow[]).map((w) => {
              const group = plan.steps.filter((s) => s.window === w)
              if (!group.length) return null
              return (
                <div key={w}>
                  <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: 'var(--pg-tool-teal-dark, #0f766e)' }}>
                    {WINDOW_LABELS[w][locale]}
                  </h3>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {group.map((step) => {
                      const isDone = doneIds.includes(step.id)
                      return (
                        <label
                          key={step.id}
                          style={{
                            display: 'flex',
                            gap: 12,
                            alignItems: 'flex-start',
                            padding: 14,
                            borderRadius: 12,
                            border: '1px solid var(--pg-tool-border, #e2e8f0)',
                            background: isDone ? '#f0fdfa' : '#ffffff',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => toggleDone(step.id)}
                            style={{ marginTop: 4, width: 18, height: 18 }}
                          />
                          <div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span
                                className={
                                  step.priority === 'P0'
                                    ? 'pg-badge pg-badge-warn-soft'
                                    : 'pg-badge pg-badge-teal-soft'
                                }
                              >
                                {step.priority}
                              </span>
                              <strong style={{ textDecoration: isDone ? 'line-through' : 'none' }}>
                                {step.title[locale]}
                              </strong>
                            </div>
                            <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: 'var(--pg-tool-muted)' }}>
                              {step.detail[locale]}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

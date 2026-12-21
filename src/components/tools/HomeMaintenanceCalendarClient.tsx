'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import {
  buildHomeMaintenanceCalendar,
  type HomeClimate,
  type MaintenanceFreq,
  type PropertyType,
} from '@/lib/toolsMath'

const FREQ_LABELS: Record<MaintenanceFreq, Record<Locale, string>> = {
  monthly: { pt: 'Todo mês', en: 'Monthly', es: 'Cada mes' },
  quarterly: { pt: 'A cada 3 meses', en: 'Quarterly (every 3 months)', es: 'Cada 3 meses' },
  semiannual: { pt: 'A cada 6 meses', en: 'Every 6 months', es: 'Cada 6 meses' },
  annual: { pt: '1 vez por ano', en: 'Once a year', es: 'Una vez al año' },
}

export function HomeMaintenanceCalendarClient({ locale }: { locale: Locale }) {
  const [propertyType, setPropertyType] = useState<PropertyType>('house')
  const [hasGardenOrRoof, setHasGardenOrRoof] = useState(true)
  const [hasAc, setHasAc] = useState(true)
  const [hasWaterTank, setHasWaterTank] = useState(true)
  const [climate, setClimate] = useState<HomeClimate>('temperate')
  const [doneIds, setDoneIds] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const cal = useMemo(
    () =>
      buildHomeMaintenanceCalendar({
        propertyType,
        hasGardenOrRoof,
        hasAc,
        hasWaterTank,
        climate,
      }),
    [propertyType, hasGardenOrRoof, hasAc, hasWaterTank, climate],
  )

  const toggleDone = (id: string) => {
    setDoneIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const summaryText = useMemo(() => {
    const header =
      locale === 'en'
        ? 'PratiGuide Annual Home Maintenance Calendar:'
        : locale === 'es'
          ? 'Calendario Anual de Mantenimiento del Hogar PratiGuide:'
          : 'Calendário Anual de Manutenção da Casa PratiGuide:'
    const lines = [header]
    for (const f of ['monthly', 'quarterly', 'semiannual', 'annual'] as MaintenanceFreq[]) {
      const group = cal.tasks.filter((t) => t.frequency === f)
      if (!group.length) continue
      lines.push('', `[${FREQ_LABELS[f][locale]}]`)
      for (const t of group) {
        lines.push(`- ${t.title[locale]} (${t.why[locale]})`)
      }
    }
    return lines.join('\n')
  }, [cal, locale])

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
            {locale === 'en' ? 'Property profile' : locale === 'es' ? 'Perfil del inmueble' : 'Perfil do seu imóvel'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Tailor the preventive checklist to your home type and print it for your utility room or fridge.'
              : locale === 'es'
                ? 'Adapte la agenda preventiva a su vivienda e imprímala para tenerla a mano.'
                : 'Personalize a agenda preventiva conforme o tipo de imóvel e imprima para deixar na área de serviço ou geladeira.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Property type' : locale === 'es' ? 'Tipo de vivienda' : 'Tipo de imóvel'}</span>
            </div>
            <div className="pg-pill-grid">
              {[
                { id: 'house' as const, pt: 'Casa / sobrado', en: 'House', es: 'Casa' },
                { id: 'apartment' as const, pt: 'Apartamento', en: 'Apartment', es: 'Departamento' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPropertyType(opt.id)
                    if (opt.id === 'apartment') {
                      setHasGardenOrRoof(false)
                      setHasWaterTank(false)
                    } else {
                      setHasGardenOrRoof(true)
                      setHasWaterTank(true)
                    }
                  }}
                  className={propertyType === opt.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {opt[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Local climate' : locale === 'es' ? 'Clima local' : 'Clima da região'}</span>
            </div>
            <div className="pg-pill-grid">
              {[
                { id: 'temperate' as const, pt: 'Ameno / padrão', en: 'Temperate', es: 'Templado' },
                { id: 'humid_coastal' as const, pt: 'Úmido / litoral', en: 'Humid / coastal', es: 'Húmedo / costa' },
                { id: 'dry' as const, pt: 'Seco / quente', en: 'Dry / hot', es: 'Seco / caluroso' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setClimate(opt.id)}
                  className={climate === opt.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {opt[locale]}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
              <input type="checkbox" checked={hasAc} onChange={(e) => setHasAc(e.target.checked)} />
              {locale === 'en' ? 'Has air conditioning' : locale === 'es' ? 'Tiene aire acondicionado' : 'Possui ar-condicionado'}
            </label>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
              <input type="checkbox" checked={hasGardenOrRoof} onChange={(e) => setHasGardenOrRoof(e.target.checked)} />
              {locale === 'en' ? 'Own roof / gutters / yard drains' : locale === 'es' ? 'Techo propio / canaletas / patio' : 'Possui telhado próprio, calhas ou quintal'}
            </label>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
              <input type="checkbox" checked={hasWaterTank} onChange={(e) => setHasWaterTank(e.target.checked)} />
              {locale === 'en' ? 'Private water storage tank' : locale === 'es' ? 'Tanque de agua propio' : 'Possui caixa d’água individual'}
            </label>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Calendar summary' : locale === 'es' ? 'Resumen de la agenda' : 'Resumo da agenda anual'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Small preventive checks take 15 minutes and avoid expensive emergency repairs.'
              : locale === 'es'
                ? 'Revisiones preventivas de 15 minutos evitan reparaciones urgentes costosas.'
                : 'Revisões preventivas curtas evitam infiltrações, curtos e obras emergenciais caras.'}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">{locale === 'en' ? 'Total routines' : locale === 'es' ? 'Rutinas totales' : 'Rotinas no plano'}</span>
              <span className="pg-kpi-value">{cal.tasks.length}</span>
              <span className="pg-kpi-sub">{doneIds.length} marcadas</span>
            </div>
            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{FREQ_LABELS.monthly[locale]}</span>
              <span className="pg-kpi-value">{cal.counts.monthly}</span>
            </div>
            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{FREQ_LABELS.quarterly[locale]}</span>
              <span className="pg-kpi-value">{cal.counts.quarterly}</span>
            </div>
            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? '6-month / Annual' : locale === 'es' ? 'Semestral / Anual' : 'Semestral / Anual'}</span>
              <span className="pg-kpi-value">{cal.counts.semiannual + cal.counts.annual}</span>
            </div>
          </div>

          <div className="pg-actions-row">
            <button type="button" onClick={handleCopy} className="pg-btn-teal">
              {copied
                ? locale === 'en'
                  ? 'Calendar copied'
                  : locale === 'es'
                    ? 'Agenda copiada'
                    : 'Agenda copiada'
                : locale === 'en'
                  ? 'Copy calendar'
                  : locale === 'es'
                    ? 'Copiar agenda'
                    : 'Copiar calendário'}
            </button>
            <button type="button" onClick={() => window.print()} className="pg-btn-ghost">
              {locale === 'en' ? 'Print / Save PDF' : locale === 'es' ? 'Imprimir / PDF' : 'Imprimir / Salvar PDF'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Preventive maintenance checklist' : locale === 'es' ? 'Lista de mantenimiento preventivo' : 'Checklist preventivo por frequência'}
        </h2>
        <div style={{ display: 'grid', gap: 18 }}>
          {(['monthly', 'quarterly', 'semiannual', 'annual'] as MaintenanceFreq[]).map((freq) => {
            const group = cal.tasks.filter((t) => t.frequency === freq)
            if (!group.length) return null
            return (
              <div key={freq}>
                <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: 'var(--pg-tool-teal-dark, #0f766e)' }}>
                  {FREQ_LABELS[freq][locale]}
                </h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {group.map((task) => {
                    const checked = doneIds.includes(task.id)
                    return (
                      <label
                        key={task.id}
                        style={{
                          display: 'flex',
                          gap: 12,
                          alignItems: 'flex-start',
                          padding: 14,
                          borderRadius: 12,
                          border: '1px solid var(--pg-tool-border, #e2e8f0)',
                          background: checked ? '#f0fdfa' : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDone(task.id)}
                          style={{ marginTop: 4, width: 18, height: 18 }}
                        />
                        <div>
                          <strong style={{ textDecoration: checked ? 'line-through' : 'none' }}>
                            {task.title[locale]}
                          </strong>
                          <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--pg-tool-muted)' }}>
                            {task.why[locale]}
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
      </section>
    </div>
  )
}

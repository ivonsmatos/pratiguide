'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { evaluateBackup321 } from '@/lib/toolsMath'

export function Backup321PlannerClient({ locale }: { locale: Locale }) {
  const [dataSizeTb, setDataSizeTb] = useState(2)
  const [hasLocalBackup, setHasLocalBackup] = useState(true)
  const [localMediumDiffers, setLocalMediumDiffers] = useState(true)
  const [hasOffsiteBackup, setHasOffsiteBackup] = useState(false)
  const [hasImmutableOrOffline, setHasImmutableOrOffline] = useState(false)
  const [testedRestoreRecently, setTestedRestoreRecently] = useState(false)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      evaluateBackup321({
        dataSizeTb,
        hasLocalBackup,
        localMediumDiffers,
        hasOffsiteBackup,
        hasImmutableOrOffline,
        testedRestoreRecently,
      }),
    [
      dataSizeTb,
      hasLocalBackup,
      localMediumDiffers,
      hasOffsiteBackup,
      hasImmutableOrOffline,
      testedRestoreRecently,
    ],
  )

  const statusLabel =
    res.status === 'hardened_32110'
      ? locale === 'en'
        ? 'Hardened 3-2-1-1-0'
        : locale === 'es'
          ? 'Blindado 3-2-1-1-0'
          : 'Blindado (3-2-1-1-0)'
      : res.status === 'compliant_321'
        ? locale === 'en'
          ? 'Compliant 3-2-1'
          : locale === 'es'
            ? 'Cumple 3-2-1'
            : 'Regra 3-2-1 atendida'
        : res.status === 'partial'
          ? locale === 'en'
            ? 'Partial protection'
            : locale === 'es'
              ? 'Protección parcial'
              : 'Proteção parcial'
          : locale === 'en'
            ? 'High data-loss risk'
            : locale === 'es'
              ? 'Riesgo alto de pérdida'
              : 'Risco alto de perda'

  const summaryText = useMemo(() => {
    const header =
      locale === 'en'
        ? `PratiGuide Backup 3-2-1 Plan (${formatDecimal(res.dataSizeTb, 1, locale)} TB | Score ${res.score}/100 | ${statusLabel}):`
        : locale === 'es'
          ? `Plan de Backup 3-2-1 PratiGuide (${formatDecimal(res.dataSizeTb, 1, locale)} TB | Puntaje ${res.score}/100 | ${statusLabel}):`
          : `Plano de Backup 3-2-1 PratiGuide (${formatDecimal(res.dataSizeTb, 1, locale)} TB | Nota ${res.score}/100 | ${statusLabel}):`
    const lines = [header]
    if (res.gaps.length === 0) {
      lines.push(
        locale === 'en'
          ? '- All 3-2-1-1-0 criteria met. Keep testing restores every 90 days.'
          : locale === 'es'
            ? '- Todos los criterios 3-2-1-1-0 cumplidos. Siga probando restauraciones cada 90 días.'
            : '- Todos os critérios 3-2-1-1-0 atendidos. Continue testando restaurações a cada 90 dias.',
      )
    } else {
      for (const g of res.gaps) {
        lines.push(`- [${g.rule}] ${g.title[locale]}: ${g.action[locale]}`)
      }
    }
    return lines.join('\n')
  }, [res, statusLabel, locale])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  const toggles: Array<{
    id: string
    checked: boolean
    set: (v: boolean) => void
    disabled?: boolean
    label: Record<Locale, string>
  }> = [
    {
      id: 'local',
      checked: hasLocalBackup,
      set: (v) => {
        setHasLocalBackup(v)
        if (!v) setLocalMediumDiffers(false)
      },
      label: {
        pt: 'Tenho uma cópia local de backup (além dos dados em uso)',
        en: 'I have a local backup copy (separate from live working data)',
        es: 'Tengo una copia local de respaldo (aparte de los datos en uso)',
      },
    },
    {
      id: 'media',
      checked: localMediumDiffers,
      set: setLocalMediumDiffers,
      disabled: !hasLocalBackup,
      label: {
        pt: 'A cópia local fica em outra mídia/aparelho físico (ex.: HD USB ou segundo NAS)',
        en: 'Local backup is on a separate physical device/medium (e.g. USB HDD or 2nd NAS)',
        es: 'La copia local está en otro disco o equipo físico (USB o segundo NAS)',
      },
    },
    {
      id: 'offsite',
      checked: hasOffsiteBackup,
      set: setHasOffsiteBackup,
      label: {
        pt: 'Tenho pelo menos 1 cópia fora de casa (nuvem criptografada ou HD em outro endereço)',
        en: 'I keep at least 1 offsite copy (encrypted cloud or drive at another address)',
        es: 'Tengo al menos 1 copia fuera de casa (nube cifrada o disco en otra dirección)',
      },
    },
    {
      id: 'immutable',
      checked: hasImmutableOrOffline,
      set: setHasImmutableOrOffline,
      label: {
        pt: 'Tenho 1 cópia offline (desplugada) ou imutável (Object Lock contra ransomware)',
        en: 'I have 1 offline (air-gapped) or immutable copy (Object Lock vs ransomware)',
        es: 'Tengo 1 copia offline (desconectada) o inmutable contra ransomware',
      },
    },
    {
      id: 'tested',
      checked: testedRestoreRecently,
      set: setTestedRestoreRecently,
      label: {
        pt: 'Testei restaurar arquivos reais nos últimos 90 dias',
        en: 'I tested restoring real files within the last 90 days',
        es: 'Probé restaurar archivos reales en los últimos 90 días',
      },
    },
  ]

  return (
    <div>
      <div className="pg-tool-workspace">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Your current backup setup' : locale === 'es' ? 'Su configuración actual' : 'Como estão seus backups hoje'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Check what you already have in place to see exact gaps and offsite storage estimates.'
              : locale === 'es'
                ? 'Marque lo que ya tiene implementado para ver brechas exactas y costo estimado en nube.'
                : 'Marque o que você já tem funcionando para ver exatamente o que falta para cumprir a regra 3-2-1.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="b321-tb" className="pg-control-label">
                {locale === 'en' ? 'Critical data volume (TB)' : locale === 'es' ? 'Volumen de datos críticos (TB)' : 'Volume de dados críticos (TB)'}
              </label>
              <span className="pg-control-readout">{formatDecimal(dataSizeTb, 1, locale)} TB</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={0.5}
                max={20}
                step={0.5}
                value={Math.min(20, dataSizeTb)}
                onChange={(e) => setDataSizeTb(Number(e.target.value))}
                className="pg-slider"
                aria-label="TB"
              />
              <input
                id="b321-tb"
                type="number"
                min={0.1}
                max={500}
                step={0.5}
                value={dataSizeTb}
                onChange={(e) => setDataSizeTb(Math.max(0.1, Number(e.target.value) || 0.5))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {toggles.map((t) => (
              <label
                key={t.id}
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--pg-tool-border, #e2e8f0)',
                  opacity: t.disabled ? 0.5 : 1,
                  cursor: t.disabled ? 'not-allowed' : 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={t.checked}
                  disabled={t.disabled}
                  onChange={(e) => t.set(e.target.checked)}
                  style={{ marginTop: 3, width: 17, height: 17 }}
                />
                <span style={{ fontSize: '0.92rem' }}>{t.label[locale]}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? '3-2-1 readiness score' : locale === 'es' ? 'Diagnóstico 3-2-1' : 'Diagnóstico 3-2-1'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'RAID keeps a server online during disk failure, but it is NOT a backup.'
              : locale === 'es'
                ? 'RAID mantiene el servidor encendido ante fallo de disco, pero NO es un backup.'
                : 'Lembrete: RAID garante disponibilidade se um disco falhar, mas NÃO substitui backup.'}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">{locale === 'en' ? 'Score' : locale === 'es' ? 'Puntaje' : 'Pontuação'}</span>
              <span className="pg-kpi-value">{res.score}/100</span>
              <span className="pg-kpi-sub">{statusLabel}</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Copies / Media / Offsite' : locale === 'es' ? 'Copias / Medios / Externa' : 'Cópias / Mídias / Fora'}</span>
              <span className="pg-kpi-value">
                {res.totalCopies} - {res.mediaTypesCount} - {res.offsiteCount}
              </span>
              <span className="pg-kpi-sub">{locale === 'en' ? 'Target: 3 - 2 - 1' : locale === 'es' ? 'Meta: 3 - 2 - 1' : 'Meta: 3 - 2 - 1'}</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Est. cloud offsite' : locale === 'es' ? 'Nube externa est.' : 'Nuvem externa est.'}
              </span>
              <span className="pg-kpi-value">~US$ {formatDecimal(res.estimatedCloudUsdMonth, 0, locale)}/mês</span>
              <span className="pg-kpi-sub">
                {locale === 'en' ? 'Object storage (~$6/TB)' : locale === 'es' ? 'Object storage (~$6/TB)' : 'Object storage (~US$ 6/TB)'}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Open gaps' : locale === 'es' ? 'Brechas' : 'Pendências'}</span>
              <span className="pg-kpi-value">{res.gaps.length}</span>
              <span className="pg-kpi-sub">
                {res.gaps.length === 0
                  ? locale === 'en'
                    ? 'Ready'
                    : locale === 'es'
                      ? 'Listo'
                      : 'Tudo em ordem'
                  : locale === 'en'
                    ? 'Action items below'
                    : locale === 'es'
                      ? 'Acciones abajo'
                      : 'Veja o plano abaixo'}
              </span>
            </div>
          </div>

          <div className="pg-actions-row">
            <button type="button" onClick={handleCopy} className="pg-btn-teal">
              {copied
                ? locale === 'en'
                  ? 'Plan copied'
                  : locale === 'es'
                    ? 'Plan copiado'
                    : 'Plano copiado'
                : locale === 'en'
                  ? 'Copy backup plan'
                  : locale === 'es'
                    ? 'Copiar plan'
                    : 'Copiar plano 3-2-1'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'What to fix next' : locale === 'es' ? 'Próximos pasos recomendados' : 'O que falta no seu plano de backup'}
        </h2>
        {res.gaps.length === 0 ? (
          <p className="pg-tool-card-sub" style={{ marginBottom: 0 }}>
            {locale === 'en'
              ? 'Your setup meets 3-2-1-1-0 best practices. Keep a quarterly reminder to test a real restore.'
              : locale === 'es'
                ? 'Su configuración cumple 3-2-1-1-0. Mantenga un recordatorio trimestral para probar restauraciones.'
                : 'Seu ambiente atende ao padrão 3-2-1-1-0. Mantenha um lembrete trimestral para testar a restauração de arquivos reais.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {res.gaps.map((g) => (
              <div
                key={g.id}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--pg-tool-border, #e2e8f0)',
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                  <span className="pg-badge pg-badge-warn-soft">{g.rule}</span>
                  <strong>{g.title[locale]}</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--pg-tool-muted)' }}>{g.action[locale]}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

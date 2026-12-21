'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import { SCAM_SCENARIOS, scoreScamQuiz } from '@/lib/toolsMath'

export function ScamSimulatorClient({ locale }: { locale: Locale }) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)

  const score = useMemo(() => scoreScamQuiz(answers), [answers])

  const choose = (id: string, guessIsScam: boolean) => {
    setAnswers((prev) => ({ ...prev, [id]: guessIsScam }))
  }

  const reset = () => setAnswers({})

  const levelLabel =
    score.answered < score.total
      ? locale === 'en'
        ? 'In progress'
        : locale === 'es'
          ? 'En curso'
          : 'Em andamento'
      : score.level === 'expert'
        ? locale === 'en'
          ? 'Scam radar: Sharp'
          : locale === 'es'
            ? 'Radar anti-estafas: Alto'
            : 'Radar antigolpes: Afiado'
        : score.level === 'good'
          ? locale === 'en'
            ? 'Good, stay alert'
            : locale === 'es'
              ? 'Bien, mantente alerta'
              : 'Bom, mas atenção aos detalhes'
          : locale === 'en'
            ? 'Review red flags carefully'
            : locale === 'es'
              ? 'Repasa las señales de alerta'
              : 'Reforce os sinais de alerta'

  const handleCopy = async () => {
    const text =
      locale === 'en'
        ? `I scored ${score.correct}/${score.total} (${score.pct}%) on the PratiGuide Scam Simulator Quiz! Try it: https://pratiguide.com/en/scam-simulator-quiz`
        : locale === 'es'
          ? `Acerté ${score.correct}/${score.total} (${score.pct}%) en el Simulador de Estafas de PratiGuide. Pruébalo: https://pratiguide.com/es/simulador-de-estafas`
          : `Acertei ${score.correct}/${score.total} (${score.pct}%) no Simulador de Golpes do PratiGuide! Teste com sua família: https://pratiguide.com/pt/simulador-de-golpes`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      <section className="pg-tool-card" style={{ marginBottom: 22 }}>
        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">{locale === 'en' ? 'Score' : locale === 'es' ? 'Puntaje' : 'Acertos'}</span>
            <span className="pg-kpi-value">
              {score.correct} / {score.total}
            </span>
            <span className="pg-kpi-sub">{score.pct}%</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Answered' : locale === 'es' ? 'Respondidas' : 'Respondidas'}</span>
            <span className="pg-kpi-value">
              {score.answered} / {score.total}
            </span>
            <span className="pg-kpi-sub">{levelLabel}</span>
          </div>
        </div>

        <div className="pg-actions-row">
          <button type="button" onClick={handleCopy} className="pg-btn-teal" disabled={score.answered === 0}>
            {copied
              ? locale === 'en'
                ? 'Result copied'
                : locale === 'es'
                  ? 'Resultado copiado'
                  : 'Resultado copiado'
              : locale === 'en'
                ? 'Share score with family'
                : locale === 'es'
                  ? 'Compartir resultado'
                  : 'Compartilhar nota com a família'}
          </button>
          <button type="button" onClick={reset} className="pg-btn-ghost">
            {locale === 'en' ? 'Restart quiz' : locale === 'es' ? 'Reiniciar quiz' : 'Recomeçar quiz'}
          </button>
        </div>
      </section>

      <div style={{ display: 'grid', gap: 18 }}>
        {SCAM_SCENARIOS.map((sc, idx) => {
          const picked = answers[sc.id]
          const hasPicked = typeof picked === 'boolean'
          const isRight = hasPicked && picked === sc.isScam
          return (
            <article key={sc.id} className="pg-tool-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <span className="pg-badge pg-badge-teal-soft">
                  #{idx + 1} | {sc.channel}
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--pg-tool-muted)' }}>
                  {sc.sender[locale]}
                </span>
              </div>

              <blockquote
                style={{
                  margin: '0 0 14px',
                  padding: '14px 16px',
                  borderLeft: '4px solid var(--pg-tool-teal, #0d9488)',
                  background: '#f8fafc',
                  borderRadius: '0 10px 10px 0',
                  fontSize: '0.96rem',
                }}
              >
                {sc.message[locale]}
              </blockquote>

              <div className="pg-pill-grid" style={{ maxWidth: 420 }}>
                <button
                  type="button"
                  onClick={() => choose(sc.id, true)}
                  className={picked === true ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {locale === 'en' ? 'Scam / Fraud' : locale === 'es' ? 'Es estafa' : 'É golpe'}
                </button>
                <button
                  type="button"
                  onClick={() => choose(sc.id, false)}
                  className={picked === false ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {locale === 'en' ? 'Legitimate' : locale === 'es' ? 'Es legítimo' : 'É legítimo'}
                </button>
              </div>

              {hasPicked ? (
                <div
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 12,
                    background: isRight ? '#f0fdfa' : '#fff7ed',
                    border: `1px solid ${isRight ? '#99f6e4' : '#fed7aa'}`,
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: 6 }}>
                    {isRight
                      ? locale === 'en'
                        ? 'Correct!'
                        : locale === 'es'
                          ? '¡Correcto!'
                          : 'Acertou!'
                      : locale === 'en'
                        ? 'Watch out!'
                        : locale === 'es'
                          ? '¡Cuidado!'
                          : 'Atenção!'}
                  </strong>
                  <p style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>{sc.explanation[locale]}</p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', color: 'var(--pg-tool-muted)' }}>
                    {sc.redFlags[locale].map((rf, i) => (
                      <li key={i}>{rf}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          )
        })}
      </div>
    </div>
  )
}

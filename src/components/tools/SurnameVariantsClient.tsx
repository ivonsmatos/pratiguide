'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import { generateSurnameVariants } from '@/lib/toolsMath'

const EXAMPLES = ['Souza', 'Schmitt', 'Giannini', 'Müller', 'Rodrigues', 'Chaves']

export function SurnameVariantsClient({ locale }: { locale: Locale }) {
  const [surname, setSurname] = useState('Schmitt')
  const [copied, setCopied] = useState(false)

  const res = useMemo(() => generateSurnameVariants(surname), [surname])

  const summaryText = useMemo(() => {
    const list = [res.base, ...res.variants].filter(Boolean)
    if (locale === 'en') {
      return `PratiGuide Surname Search Variants for "${res.base}":\n${list.join(', ')}`
    }
    if (locale === 'es') {
      return `Variantes de Apellido PratiGuide para "${res.base}":\n${list.join(', ')}`
    }
    return `Variantes de Sobrenome PratiGuide para "${res.base}":\n${list.join(', ')}`
  }, [res, locale])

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
    <div className="pg-tool-workspace">
      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Enter a family surname' : locale === 'es' ? 'Ingrese un apellido familiar' : 'Digite o sobrenome da família'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? '19th and early 20th-century clerks wrote surnames by ear. Test historical spelling swaps in FamilySearch, passenger lists and civil registries.'
            : locale === 'es'
              ? 'Los escribanos antiguos anotaban apellidos de oído. Pruebe estas grafías históricas en FamilySearch, listas de barcos y registros civiles.'
              : 'Escrivães de cartórios, igrejas e portos anotavam sobrenomes de ouvido. Teste essas grafias históricas no FamilySearch, SIAN e livros paroquiais.'}
        </p>

        <div className="pg-control-block">
          <label htmlFor="sn-input" className="pg-control-label" style={{ display: 'block', marginBottom: 8 }}>
            {locale === 'en' ? 'Surname' : locale === 'es' ? 'Apellido' : 'Sobrenome'}
          </label>
          <input
            id="sn-input"
            type="text"
            value={surname}
            onChange={(e) => setSurname(e.target.value)}
            placeholder="Ex.: Schmitt, Giannini, Souza"
            className="pg-num-input"
            style={{ width: '100%', textAlign: 'left' }}
          />
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <span className="pg-control-label" style={{ display: 'block', marginBottom: 8 }}>
            {locale === 'en' ? 'Quick examples' : locale === 'es' ? 'Ejemplos rápidos' : 'Exemplos rápidos'}
          </span>
          <div className="pg-pill-grid">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setSurname(ex)}
                className={surname.toLowerCase() === ex.toLowerCase() ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Historical spelling variants' : locale === 'es' ? 'Variantes históricas sugeridas' : 'Grafias históricas para pesquisar'}
        </h2>
        <p className="pg-tool-card-sub">
          {res.variants.length > 0
            ? locale === 'en'
              ? `${res.variants.length} likely variants generated for "${res.base}".`
              : locale === 'es'
                ? `${res.variants.length} variantes probables generadas para "${res.base}".`
                : `${res.variants.length} grafias prováveis geradas para "${res.base}".`
            : locale === 'en'
              ? 'Type a surname on the left to generate historical spelling variants.'
              : locale === 'es'
                ? 'Escriba un apellido a la izquierda para ver variantes.'
                : 'Digite um sobrenome ao lado para gerar variantes históricas.'}
        </p>

        {res.variants.length > 0 ? (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              <span className="pg-badge pg-badge-teal-soft" style={{ fontSize: '0.92rem', padding: '6px 12px' }}>
                {res.base}
              </span>
              {res.variants.map((v) => (
                <span
                  key={v}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid var(--pg-tool-border, #cbd5e1)',
                    background: '#f8fafc',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                  }}
                >
                  {v}
                </span>
              ))}
            </div>

            <div className="pg-actions-row">
              <button type="button" onClick={handleCopy} className="pg-btn-teal">
                {copied
                  ? locale === 'en'
                    ? 'Variants copied'
                    : locale === 'es'
                      ? 'Variantes copiadas'
                      : 'Lista copiada'
                  : locale === 'en'
                    ? 'Copy all variants'
                    : locale === 'es'
                      ? 'Copiar variantes'
                      : 'Copiar lista de variantes'}
              </button>
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}

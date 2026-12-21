'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import {
  buildGenealogyCitation,
  calculateBirthYearRange,
  type RecordSourceType,
} from '@/lib/toolsMath'

export function GenealogyToolClient({ locale }: { locale: Locale }) {
  const [sourceType, setSourceType] = useState<RecordSourceType>('igreja')
  const [personName, setPersonName] = useState('João da Silva')
  const [eventType, setEventType] = useState(
    locale === 'en' ? 'Baptism' : locale === 'es' ? 'Bautismo' : 'Batismo',
  )
  const [eventDate, setEventDate] = useState('12/05/1898')
  const [place, setPlace] = useState('Campinas, São Paulo, Brasil')
  const [archive, setArchive] = useState('Paróquia N. S. da Conceição')
  const [book, setBook] = useState('4')
  const [page, setPage] = useState('94v')
  const [entry, setEntry] = useState('112')
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState(false)

  // Birth year calculator state
  const [calcEventYear, setCalcEventYear] = useState(1921)
  const [calcAge, setCalcAge] = useState(23)

  const citation = useMemo(
    () =>
      buildGenealogyCitation(
        { sourceType, personName, eventType, eventDate, place, archive, book, page, entry, url },
        locale,
      ),
    [sourceType, personName, eventType, eventDate, place, archive, book, page, entry, url, locale],
  )

  const birthRange = useMemo(
    () => calculateBirthYearRange(calcEventYear, calcAge),
    [calcEventYear, calcAge],
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation)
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
            {locale === 'en' ? 'Source details' : locale === 'es' ? 'Datos de la fuente' : 'Dados do registro'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Fill what is visible on the record to generate a verifiable citation.'
              : locale === 'es'
                ? 'Complete los campos visibles en el documento para generar una cita verificable.'
                : 'Preencha o que consta na imagem do livro para gerar uma citação verificável.'}
          </p>

          <div className="pg-pill-grid" style={{ marginBottom: 16 }}>
            {(
              [
                ['igreja', locale === 'en' ? 'Church' : locale === 'es' ? 'Iglesia' : 'Igreja'],
                ['cartorio', locale === 'en' ? 'Civil' : locale === 'es' ? 'Registro Civil' : 'Cartório'],
                ['navio', locale === 'en' ? 'Ship list' : locale === 'es' ? 'Barco' : 'Navio'],
                ['jornal', locale === 'en' ? 'Newspaper' : locale === 'es' ? 'Periódico' : 'Jornal'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSourceType(val)}
                className={sourceType === val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            <label className="pg-control-label">
              {locale === 'en' ? 'Person name' : locale === 'es' ? 'Nombre del ancestro' : 'Nome do ancestral'}
              <input
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="pg-num-input"
                style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label className="pg-control-label">
                {locale === 'en' ? 'Event' : locale === 'es' ? 'Evento' : 'Evento'}
                <input
                  type="text"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="pg-num-input"
                  style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
                />
              </label>
              <label className="pg-control-label">
                {locale === 'en' ? 'Date' : locale === 'es' ? 'Fecha' : 'Data'}
                <input
                  type="text"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="pg-num-input"
                  style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
                />
              </label>
            </div>
            <label className="pg-control-label">
              {locale === 'en' ? 'City / State' : locale === 'es' ? 'Ciudad / Estado' : 'Cidade / Estado'}
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="pg-num-input"
                style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
              />
            </label>
            <label className="pg-control-label">
              {locale === 'en' ? 'Parish / Registry / Archive' : locale === 'es' ? 'Parroquia / Archivo' : 'Paróquia / Cartório / Acervo'}
              <input
                type="text"
                value={archive}
                onChange={(e) => setArchive(e.target.value)}
                className="pg-num-input"
                style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <label className="pg-control-label">
                {locale === 'en' ? 'Book' : locale === 'es' ? 'Libro' : 'Livro'}
                <input
                  type="text"
                  value={book}
                  onChange={(e) => setBook(e.target.value)}
                  className="pg-num-input"
                  style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
                />
              </label>
              <label className="pg-control-label">
                {locale === 'en' ? 'Page' : locale === 'es' ? 'Folio' : 'Folha'}
                <input
                  type="text"
                  value={page}
                  onChange={(e) => setPage(e.target.value)}
                  className="pg-num-input"
                  style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
                />
              </label>
              <label className="pg-control-label">
                {locale === 'en' ? 'Entry' : locale === 'es' ? 'Asiento' : 'Termo'}
                <input
                  type="text"
                  value={entry}
                  onChange={(e) => setEntry(e.target.value)}
                  className="pg-num-input"
                  style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
                />
              </label>
            </div>
            <label className="pg-control-label">
              URL (FamilySearch / Hemeroteca)
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="pg-num-input"
                style={{ width: '100%', textAlign: 'left', marginTop: 4 }}
              />
            </label>
          </div>
        </section>

        <div style={{ display: 'grid', gap: 20 }}>
          <section className="pg-tool-card" aria-live="polite">
            <h2 className="pg-tool-card-title">
              {locale === 'en' ? 'Ready-to-paste citation' : locale === 'es' ? 'Cita lista para copiar' : 'Citação padronizada pronta'}
            </h2>
            <p className="pg-tool-card-sub">
              {locale === 'en'
                ? 'Paste directly into FamilySearch, Gramps or your ancestor dossier.'
                : locale === 'es'
                  ? 'Pegue directamente en FamilySearch, Gramps o su dossier familiar.'
                  : 'Cole direto no FamilySearch, Gramps ou no dossiê do ancestral.'}
            </p>
            <textarea
              readOnly
              value={citation}
              className="pg-summary-textarea"
              style={{ minHeight: 110 }}
            />
            <button type="button" onClick={handleCopy} className="pg-btn-teal">
              {copied
                ? locale === 'en'
                  ? 'Citation copied'
                  : locale === 'es'
                    ? 'Cita copiada'
                    : 'Citação copiada'
                : locale === 'en'
                  ? 'Copy citation'
                  : locale === 'es'
                    ? 'Copiar cita'
                    : 'Copiar citação'}
            </button>
          </section>

          <section className="pg-tool-card" aria-live="polite">
            <h2 className="pg-tool-card-title">
              {locale === 'en' ? 'Historical birth year calculator' : locale === 'es' ? 'Calculadora de año de nacimiento' : 'Calculadora de ano de nascimento'}
            </h2>
            <p className="pg-tool-card-sub">
              {locale === 'en'
                ? 'Enter the record year and declared age to estimate the exact birth window.'
                : locale === 'es'
                  ? 'Ingrese el año del registro y la edad declarada para estimar el rango de nacimiento.'
                  : 'Informe o ano do registro e a idade declarada para estimar a janela de busca.'}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <label className="pg-control-label">
                {locale === 'en' ? 'Record year' : locale === 'es' ? 'Año del registro' : 'Ano do registro'}
                <input
                  type="number"
                  min={1500}
                  max={2026}
                  value={calcEventYear}
                  onChange={(e) => setCalcEventYear(Number(e.target.value) || 1920)}
                  className="pg-num-input"
                  style={{ width: '100%', marginTop: 4 }}
                />
              </label>
              <label className="pg-control-label">
                {locale === 'en' ? 'Declared age' : locale === 'es' ? 'Edad declarada' : 'Idade declarada'}
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={calcAge}
                  onChange={(e) => setCalcAge(Number(e.target.value) || 0)}
                  className="pg-num-input"
                  style={{ width: '100%', marginTop: 4 }}
                />
              </label>
            </div>
            <div className="pg-inset-summary" style={{ marginBottom: 10 }}>
              <div className="pg-inset-summary-label">
                <strong>{locale === 'en' ? 'Estimated birth year' : locale === 'es' ? 'Nacimiento estimado' : 'Nascimento estimado'}</strong>
                <span>
                  {locale === 'en'
                    ? `Recommended search window (±2y): ${birthRange.searchMin} to ${birthRange.searchMax}`
                    : locale === 'es'
                      ? `Ventana de búsqueda (±2 años): ${birthRange.searchMin} a ${birthRange.searchMax}`
                      : `Janela recomendada de busca (±2 anos): ${birthRange.searchMin} a ${birthRange.searchMax}`}
                </span>
              </div>
              <span className="pg-inset-summary-value">
                {birthRange.exactMin}–{birthRange.exactMax}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

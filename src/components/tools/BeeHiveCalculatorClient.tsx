'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import {
  BEE_SPECIES_LIST,
  calculateBeeHive,
  type BeeSpeciesId,
  type ClimateType,
  type SpaceType,
} from '@/lib/toolsMath'

export function BeeHiveCalculatorClient({ locale }: { locale: Locale }) {
  const [speciesId, setSpeciesId] = useState<BeeSpeciesId>('jatai')
  const [climate, setClimate] = useState<ClimateType>('ameno')
  const [space, setSpace] = useState<SpaceType>('quintal')
  const [copied, setCopied] = useState(false)

  const res = useMemo(() => calculateBeeHive(speciesId, climate, space), [speciesId, climate, space])

  const summaryText = useMemo(() => {
    const s = res.spec
    const inpaLine = `INPA: Ninho/Sobreninho ${s.inpaBaseCm}×${s.inpaBaseCm}×${s.inpaNestHeightCm} cm | Melgueira ${s.inpaBaseCm}×${s.inpaBaseCm}×${s.inpaHoneyHeightCm} cm | Madeira ${res.woodCm} cm`
    const nordLine = s.nordestinaCm
      ? `Nordestina: ${s.nordestinaCm[0]}×${s.nordestinaCm[1]}×${s.nordestinaCm[2]} cm (interno) | Madeira ${res.woodCm} cm`
      : locale === 'en'
        ? 'Nordestina: Not recommended for this small species (use INPA)'
        : locale === 'es'
          ? 'Nordestina: No recomendada para esta especie pequeña (use INPA)'
          : 'Nordestina: Pouco indicada para esta espécie pequena (prefira INPA)'
    return [
      `Caixa Racional PratiGuide: ${s.name[locale]} (${s.scientific})`,
      `- Modelo recomendado: ${res.recommendedModel}`,
      `- ${inpaLine}`,
      `- ${nordLine}`,
      `- Volume ninho+sobreninho: ${formatDecimal(res.nestVolumeL, 2, locale)} L | Base externa: ${res.externalBaseCm}×${res.externalBaseCm} cm`,
    ].join('\n')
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
    <div>
      <div className="pg-tool-workspace">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Species & environment' : locale === 'es' ? 'Especie y entorno' : 'Espécie e ambiente'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Always choose a stingless bee species native to your region.'
              : locale === 'es'
                ? 'Elija siempre una especie nativa de su región.'
                : 'Escolha sempre uma espécie nativa de ocorrência natural na sua região.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Species' : locale === 'es' ? 'Especie' : 'Espécie'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {BEE_SPECIES_LIST.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSpeciesId(sp.id)}
                  className={speciesId === sp.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {sp.name[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Local climate' : locale === 'es' ? 'Clima local' : 'Clima da região'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {(
                [
                  ['quente', locale === 'en' ? 'Hot' : locale === 'es' ? 'Cálido' : 'Quente'],
                  ['ameno', locale === 'en' ? 'Mild' : locale === 'es' ? 'Templado' : 'Ameno'],
                  ['frio', locale === 'en' ? 'Cold winter' : locale === 'es' ? 'Invierno frío' : 'Inverno frio'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setClimate(val)}
                  className={climate === val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Space' : locale === 'es' ? 'Espacio' : 'Local de instalação'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {(
                [
                  ['varanda', locale === 'en' ? 'Balcony / Apt' : locale === 'es' ? 'Balcón / Depto' : 'Varanda / Apto'],
                  ['quintal', locale === 'en' ? 'Backyard' : locale === 'es' ? 'Patio' : 'Quintal urbano'],
                  ['sitio', locale === 'en' ? 'Farm / Rural' : locale === 'es' ? 'Campo / Rural' : 'Sítio / Rural'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSpace(val)}
                  className={space === val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-inset-summary">
            <div className="pg-inset-summary-label">
              <strong>{locale === 'en' ? 'Recommended model' : locale === 'es' ? 'Modelo recomendado' : 'Modelo recomendado'}</strong>
              <span>{res.spec.scientific}</span>
            </div>
            <span className="pg-inset-summary-value">{res.recommendedModel}</span>
          </div>
        </section>

        <section aria-live="polite">
          <div className="pg-results-header">
            <h2>
              {locale === 'en' ? 'Internal dimensions (cm)' : locale === 'es' ? 'Medidas internas (cm)' : 'Medidas internas por modelo'}
            </h2>
          </div>

          <div className="pg-cards-grid">
            <div className={res.recommendedModel === 'INPA' ? 'pg-option-card is-selected' : 'pg-option-card'}>
              <div className="pg-option-head">
                <div>
                  <span className="pg-option-name">Modelo INPA (Vertical)</span>
                  <span className="pg-option-tagline">{res.spec.temperament[locale]}</span>
                </div>
                {res.recommendedModel === 'INPA' ? (
                  <span className="pg-badge pg-badge-selected">
                    {locale === 'en' ? 'Recommended' : locale === 'es' ? 'Recomendado' : 'Recomendado'}
                  </span>
                ) : null}
              </div>
              <div className="pg-metric-main">
                <span className="pg-metric-big">
                  {res.spec.inpaBaseCm}×{res.spec.inpaBaseCm}
                </span>
                <span className="pg-metric-unit">cm</span>
              </div>
              <p className="pg-metric-sub">
                {locale === 'en'
                  ? `External footprint: ${res.externalBaseCm}×${res.externalBaseCm} cm`
                  : locale === 'es'
                    ? `Base externa: ${res.externalBaseCm}×${res.externalBaseCm} cm`
                    : `Base externa aproximada: ${res.externalBaseCm}×${res.externalBaseCm} cm`}
              </p>
              <div className="pg-spec-list">
                <div className="pg-spec-row">
                  <span>{locale === 'en' ? 'Nest / Super height' : locale === 'es' ? 'Alto nido / sobrenido' : 'Altura ninho / sobreninho'}</span>
                  <strong>{res.spec.inpaNestHeightCm} cm</strong>
                </div>
                <div className="pg-spec-row">
                  <span>{locale === 'en' ? 'Honey super height' : locale === 'es' ? 'Alto melario' : 'Altura melgueira'}</span>
                  <strong>{res.spec.inpaHoneyHeightCm} cm</strong>
                </div>
                <div className="pg-spec-row">
                  <span>{locale === 'en' ? 'Wood thickness' : locale === 'es' ? 'Espesor madera' : 'Espessura da madeira'}</span>
                  <strong>{res.woodCm} cm</strong>
                </div>
                <div className="pg-spec-row">
                  <span>{locale === 'en' ? 'Nest volume (2 modules)' : locale === 'es' ? 'Volumen nido (2 mód.)' : 'Volume ninho (2 mód.)'}</span>
                  <strong>{formatDecimal(res.nestVolumeL, 2, locale)} L</strong>
                </div>
              </div>
            </div>

            <div
              className={
                !res.spec.nordestinaCm
                  ? 'pg-option-card is-disabled'
                  : res.recommendedModel === 'Nordestina'
                    ? 'pg-option-card is-selected'
                    : 'pg-option-card'
              }
            >
              <div className="pg-option-head">
                <div>
                  <span className="pg-option-name">Modelo Nordestina</span>
                  <span className="pg-option-tagline">
                    {locale === 'en' ? 'Horizontal box' : locale === 'es' ? 'Caja horizontal' : 'Caixa horizontal única'}
                  </span>
                </div>
                {!res.spec.nordestinaCm ? (
                  <span className="pg-badge pg-badge-muted">
                    {locale === 'en' ? 'Use INPA' : locale === 'es' ? 'Use INPA' : 'Prefira INPA'}
                  </span>
                ) : res.recommendedModel === 'Nordestina' ? (
                  <span className="pg-badge pg-badge-selected">
                    {locale === 'en' ? 'Recommended' : locale === 'es' ? 'Recomendado' : 'Recomendado'}
                  </span>
                ) : null}
              </div>

              {res.spec.nordestinaCm ? (
                <>
                  <div className="pg-metric-main">
                    <span className="pg-metric-big">
                      {res.spec.nordestinaCm[0]}×{res.spec.nordestinaCm[1]}×{res.spec.nordestinaCm[2]}
                    </span>
                    <span className="pg-metric-unit">cm</span>
                  </div>
                  <div className="pg-spec-list">
                    <div className="pg-spec-row">
                      <span>{locale === 'en' ? 'Wood thickness' : locale === 'es' ? 'Espesor madera' : 'Espessura da madeira'}</span>
                      <strong>{res.woodCm} cm</strong>
                    </div>
                    <div className="pg-spec-row">
                      <span>{locale === 'en' ? 'Native region' : locale === 'es' ? 'Región nativa' : 'Região natural'}</span>
                      <strong>{res.spec.regions[locale]}</strong>
                    </div>
                  </div>
                </>
              ) : (
                <div className="pg-disabled-box">
                  {locale === 'en'
                    ? 'For tiny species like Jatai, Mirim and Irai, the compact vertical INPA box preserves heat much better.'
                    : locale === 'es'
                      ? 'Para especies pequeñas como Jataí, Mirim e Iraí, la caja vertical INPA conserva mucho mejor el calor.'
                      : 'Para espécies pequenas (Jataí, Mirim e Iraí), o modelo INPA vertical conserva muito melhor o calor do ninho.'}
                </div>
              )}
            </div>
          </div>

          {!res.spaceSuitable ? (
            <div className="pg-warning-banner" style={{ marginTop: 16, marginBottom: 0 }}>
              <strong>
                {locale === 'en'
                  ? 'Balcony alert: this larger species is better suited to a backyard or rural area. For apartments, prefer Jatai or Mirim.'
                  : locale === 'es'
                    ? 'Aviso para balcón: esta especie grande es más adecuada para patio o campo. En departamentos prefiera Jataí o Mirim.'
                    : 'Atenção para varanda: esta espécie de porte maior exige mais espaço e pasto floral. Para apartamento, prefira Jataí ou Mirim.'}
              </strong>
            </div>
          ) : null}
        </section>
      </div>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Carpenter cut-sheet summary' : locale === 'es' ? 'Ficha de medidas para carpintería' : 'Ficha de medidas para marcenaria'}
        </h2>
        <textarea readOnly value={summaryText} className="pg-summary-textarea" />
        <button type="button" onClick={handleCopy} className="pg-btn-teal">
          {copied
            ? locale === 'en'
              ? 'Summary copied'
              : locale === 'es'
                ? 'Resumen copiado'
                : 'Resumo copiado'
            : locale === 'en'
              ? 'Copy measurements'
              : locale === 'es'
                ? 'Copiar medidas'
                : 'Copiar medidas'}
        </button>
      </section>
    </div>
  )
}

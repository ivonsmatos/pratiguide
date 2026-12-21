'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import { calculateZigbeeMesh, type ZigbeeWallType } from '@/lib/toolsMath'

export function ZigbeeMeshPlannerClient({ locale }: { locale: Locale }) {
  const [areaM2, setAreaM2] = useState(90)
  const [floors, setFloors] = useState(1)
  const [wallType, setWallType] = useState<ZigbeeWallType>('brick')
  const [batteryDevices, setBatteryDevices] = useState(14)
  const [routerDevices, setRouterDevices] = useState(3)
  const [wifi24Busy, setWifi24Busy] = useState(true)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateZigbeeMesh({
        areaM2,
        floors,
        wallType,
        batteryDevices,
        routerDevices,
        wifi24Busy,
      }),
    [areaM2, floors, wallType, batteryDevices, routerDevices, wifi24Busy],
  )

  const healthLabel =
    res.meshHealth === 'solid'
      ? locale === 'en'
        ? 'Solid mesh'
        : locale === 'es'
          ? 'Malla sólida'
          : 'Malha sólida'
      : res.meshHealth === 'borderline'
        ? locale === 'en'
          ? 'Borderline (add 1-2 routers)'
          : locale === 'es'
            ? 'Al límite (agregue 1-2 routers)'
            : 'No limite (reforce com 1-2 roteadores)'
        : locale === 'en'
          ? 'Weak mesh (dropouts likely)'
          : locale === 'es'
            ? 'Malla débil (riesgo de cortes)'
            : 'Malha fraca (risco de quedas)'

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Zigbee Mesh Plan (${res.areaM2} m², ${res.floors} floor(s), ${res.batteryDevices} battery sensors, ${res.routerDevices} routers):`,
        `- Recommended mains-powered routers: ${res.recommendedRouters} (deficit: ${res.routerDeficit})`,
        `- Mesh health: ${healthLabel}`,
        `- Suggested Zigbee channel: ${res.suggestedChannel} (keep 2.4 GHz Wi-Fi on channels 1 or 6)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Plan de Malla Zigbee PratiGuide (${res.areaM2} m², ${res.floors} piso(s), ${res.batteryDevices} sensores, ${res.routerDevices} routers):`,
        `- Routers alimentados recomendados: ${res.recommendedRouters} (faltan: ${res.routerDeficit})`,
        `- Salud de la malla: ${healthLabel}`,
        `- Canal Zigbee sugerido: ${res.suggestedChannel} (fije Wi-Fi 2.4 GHz en canales 1 o 6)`,
      ].join('\n')
    }
    return [
      `Plano de Malha Zigbee PratiGuide (${res.areaM2} m², ${res.floors} andar(es), ${res.batteryDevices} sensores a bateria, ${res.routerDevices} roteadores):`,
      `- Roteadores na tomada recomendados: ${res.recommendedRouters} (faltam: ${res.routerDeficit})`,
      `- Saúde da malha: ${healthLabel}`,
      `- Canal Zigbee sugerido: ${res.suggestedChannel} (fixe o Wi-Fi 2,4 GHz nos canais 1 ou 6)`,
    ].join('\n')
  }, [res, healthLabel, locale])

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
            {locale === 'en' ? 'Home layout & devices' : locale === 'es' ? 'Vivienda y dispositivos' : 'Características da casa e dispositivos'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Battery sensors do not repeat Zigbee signals. Only mains-powered routers (plugs, neutral switches, bulbs) strengthen the mesh.'
              : locale === 'es'
                ? 'Los sensores a batería no repiten señal. Solo enchufes e interruptores con neutro fortalecen la malla.'
                : 'Sensores a bateria não repetem sinal. Apenas tomadas inteligentes, interruptores com neutro e lâmpadas sempre energizadas atuam como roteadores.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="zb-area" className="pg-control-label">
                {locale === 'en' ? 'Home area (m²)' : locale === 'es' ? 'Área de la casa (m²)' : 'Área total do imóvel (m²)'}
              </label>
              <span className="pg-control-readout">{areaM2} m²</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={25}
                max={400}
                step={5}
                value={Math.min(400, areaM2)}
                onChange={(e) => setAreaM2(Number(e.target.value))}
                className="pg-slider"
                aria-label="m2"
              />
              <input
                id="zb-area"
                type="number"
                min={20}
                max={1000}
                value={areaM2}
                onChange={(e) => setAreaM2(Math.max(20, Number(e.target.value) || 20))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Floors' : locale === 'es' ? 'Pisos' : 'Andares'}</span>
              <span className="pg-control-readout">{floors}</span>
            </div>
            <div className="pg-pill-grid">
              {[1, 2, 3, 4].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFloors(f)}
                  className={floors === f ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {f} {f === 1 ? (locale === 'en' ? 'floor' : locale === 'es' ? 'piso' : 'andar') : locale === 'en' ? 'floors' : locale === 'es' ? 'pisos' : 'andares'}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Wall construction' : locale === 'es' ? 'Tipo de paredes' : 'Tipo de parede'}</span>
            </div>
            <div className="pg-pill-grid">
              {[
                { id: 'drywall' as const, pt: 'Drywall / madeira', en: 'Drywall / wood', es: 'Drywall / madera' },
                { id: 'brick' as const, pt: 'Alvenaria / tijolo', en: 'Brick / masonry', es: 'Ladrillo' },
                { id: 'concrete' as const, pt: 'Concreto armado', en: 'Reinforced concrete', es: 'Hormigón armado' },
              ].map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWallType(w.id)}
                  className={wallType === w.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {w[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="zb-bat" className="pg-control-label">
                {locale === 'en' ? 'Battery sensors (end devices)' : locale === 'es' ? 'Sensores a batería' : 'Sensores a bateria'}
              </label>
              <span className="pg-control-readout">{batteryDevices}</span>
            </div>
            <input
              id="zb-bat"
              type="number"
              min={0}
              max={200}
              value={batteryDevices}
              onChange={(e) => setBatteryDevices(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
            />
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <div className="pg-control-header">
              <label htmlFor="zb-rtr" className="pg-control-label">
                {locale === 'en' ? 'Current mains-powered routers' : locale === 'es' ? 'Routers actuales en enchufe' : 'Roteadores na tomada atuais'}
              </label>
              <span className="pg-control-readout">{routerDevices}</span>
            </div>
            <div className="pg-stepper-row">
              <input
                id="zb-rtr"
                type="number"
                min={0}
                max={100}
                value={routerDevices}
                onChange={(e) => setRouterDevices(Math.max(0, Number(e.target.value) || 0))}
                className="pg-num-input"
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={wifi24Busy}
                  onChange={(e) => setWifi24Busy(e.target.checked)}
                />
                {locale === 'en' ? 'Busy 2.4 GHz Wi-Fi' : locale === 'es' ? 'Wi-Fi 2.4 GHz saturado' : 'Wi-Fi 2,4 GHz congestionado'}
              </label>
            </div>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Mesh recommendation' : locale === 'es' ? 'Diagnóstico de malla' : 'Dimensionamento da malha'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Always plug your USB Zigbee coordinator on a 1.5 m USB 2.0 extension cable away from USB 3.0 ports and Wi-Fi routers.'
              : locale === 'es'
                ? 'Conecte siempre el coordinador USB Zigbee con un cable extensor USB 2.0 lejos de puertos USB 3.0 y del router Wi-Fi.'
                : 'Use sempre um cabo extensor USB 2.0 de 1 a 2 metros no coordenador Zigbee, longe de portas USB 3.0 e do roteador Wi-Fi.'}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Recommended routers' : locale === 'es' ? 'Routers recomendados' : 'Roteadores recomendados'}
              </span>
              <span className="pg-kpi-value">{res.recommendedRouters}</span>
              <span className="pg-kpi-sub">
                {res.routerDeficit === 0
                  ? locale === 'en'
                    ? 'Coverage target met'
                    : locale === 'es'
                      ? 'Meta cubierta'
                      : 'Quantidade ideal atingida'
                  : locale === 'en'
                    ? `Add ${res.routerDeficit} more smart plug(s)`
                    : locale === 'es'
                      ? `Agregue ${res.routerDeficit} enchufe(s) más`
                      : `Adicione mais ${res.routerDeficit} tomada(s)/roteador(es)`}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Mesh status' : locale === 'es' ? 'Estado' : 'Saúde da malha'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
                {healthLabel}
              </span>
              <span className="pg-kpi-sub">{res.totalDevices} dispositivos no total</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Zigbee channel' : locale === 'es' ? 'Canal Zigbee' : 'Canal Zigbee sugerido'}</span>
              <span className="pg-kpi-value">CH {res.suggestedChannel}</span>
              <span className="pg-kpi-sub">Wi-Fi 2,4 GHz em CH 1 ou 6</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Per floor minimum' : locale === 'es' ? 'Mínimo por piso' : 'Mínimo por andar'}</span>
              <span className="pg-kpi-value">{Math.ceil(res.recommendedRouters / res.floors)}</span>
              <span className="pg-kpi-sub">
                {locale === 'en' ? 'Place near stairs/hallways' : locale === 'es' ? 'Coloque en pasillos/escaleras' : 'Posicione em corredores/escadas'}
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
                  ? 'Copy mesh plan'
                  : locale === 'es'
                    ? 'Copiar plan'
                    : 'Copiar plano Zigbee'}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

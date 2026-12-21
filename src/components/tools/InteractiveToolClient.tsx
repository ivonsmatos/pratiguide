'use client'

import { useMemo, useState } from 'react'
import { NasRaidCalculatorClient } from '@/components/tools/NasRaidCalculatorClient'
import type { Locale } from '@/lib/site'

type ZigbeeItem = {
  id: string
  name: Record<Locale, string>
  category: 'coordenador' | 'sensor' | 'interruptor' | 'tomada'
  power: 'USB' | 'Bateria' | 'Rede elétrica'
  protocol: 'Zigbee 3.0' | 'Matter / Thread' | 'Zigbee / Thread'
  meshRouter: boolean
  localSupport: string
  note: Record<Locale, string>
}

const ZIGBEE_DATASET: ZigbeeItem[] = [
  {
    id: 'coord-efr32',
    name: {
      pt: 'Coordenador USB Zigbee 3.0 (chip EFR32MG21)',
      en: 'Zigbee 3.0 USB Coordinator (EFR32MG21)',
      es: 'Coordinador USB Zigbee 3.0 (chip EFR32MG21)',
    },
    category: 'coordenador',
    power: 'USB',
    protocol: 'Zigbee / Thread',
    meshRouter: true,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Use com cabo extensor USB 2.0 de 1,5 m longe de portas USB 3.0 e do roteador Wi-Fi.',
      en: 'Use with a 1.5 m USB 2.0 extension cable away from USB 3.0 ports and Wi-Fi routers.',
      es: 'Úselo con un cable extensor USB 2.0 de 1,5 m lejos de puertos USB 3.0 y del router Wi-Fi.',
    },
  },
  {
    id: 'coord-poe',
    name: {
      pt: 'Coordenador Zigbee via Ethernet PoE (chip CC2652P)',
      en: 'Ethernet PoE Zigbee Coordinator (CC2652P)',
      es: 'Coordinador Zigbee por Ethernet PoE (chip CC2652P)',
    },
    category: 'coordenador',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    meshRouter: true,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Permite posicionar o rádio no centro da casa fora do rack ou de VMs no Proxmox.',
      en: 'Lets you place the radio centrally in the house, decoupled from your server rack or Proxmox VM.',
      es: 'Permite ubicar la radio en el centro de la casa, independiente del rack o VM en Proxmox.',
    },
  },
  {
    id: 'sensor-mmwave',
    name: {
      pt: 'Sensor de presença mmWave + luminosidade',
      en: 'mmWave Presence + Lux Sensor',
      es: 'Sensor de presencia mmWave + luminosidad',
    },
    category: 'sensor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    meshRouter: true,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Detecta pessoa parada no sofá, escritório ou banheiro sem apagar a luz.',
      en: 'Detects stationary people on the couch, office or bathroom without turning lights off.',
      es: 'Detecta personas quietas en el sofá, oficina o baño sin apagar la luz.',
    },
  },
  {
    id: 'sensor-door',
    name: {
      pt: 'Sensor magnético de porta e janela compacto',
      en: 'Compact Door & Window Contact Sensor',
      es: 'Sensor magnético compacto de puerta y ventana',
    },
    category: 'sensor',
    power: 'Bateria',
    protocol: 'Zigbee 3.0',
    meshRouter: false,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Baixo consumo (1 a 2 anos por pilha CR2032); atua como dispositivo final.',
      en: 'Low power (1 to 2 years per CR2032 cell); operates as an end device.',
      es: 'Bajo consumo (1 a 2 años por pila CR2032); opera como dispositivo final.',
    },
  },
  {
    id: 'sensor-leak',
    name: {
      pt: 'Sensor de vazamento de água local',
      en: 'Local Water Leak Sensor',
      es: 'Sensor local de fuga de agua',
    },
    category: 'sensor',
    power: 'Bateria',
    protocol: 'Zigbee 3.0',
    meshRouter: false,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Ideal embaixo da pia, máquina de lavar e aquecedor com alerta crítico instantâneo.',
      en: 'Ideal under sinks, washing machines and water heaters with instant critical alerts.',
      es: 'Ideal debajo del fregadero, lavadora y calentador con alerta crítica instantánea.',
    },
  },
  {
    id: 'switch-neutral',
    name: {
      pt: 'Interruptor de parede com neutro (repetidor mesh)',
      en: 'Wall Switch with Neutral (Mesh Router)',
      es: 'Interruptor de pared con neutro (repetidor mesh)',
    },
    category: 'interruptor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    meshRouter: true,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Fortalece a malha Zigbee em toda a casa e mantém acionamento físico mesmo offline.',
      en: 'Strengthens your Zigbee mesh across the house and keeps physical wall switching offline.',
      es: 'Fortalece la malla Zigbee en toda la casa y mantiene el accionamiento físico sin internet.',
    },
  },
  {
    id: 'relay-no-neutral',
    name: {
      pt: 'Módulo relé embutido sem neutro (fim de linha)',
      en: 'In-Wall No-Neutral Relay (End Device)',
      es: 'Módulo relé empotrado sin neutro (dispositivo final)',
    },
    category: 'interruptor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    meshRouter: false,
    localSupport: 'ZHA e Zigbee2MQTT',
    note: {
      pt: 'Não atua como repetidor mesh; confira carga mínima da lâmpada antes de instalar.',
      en: 'Does not act as a mesh router; check minimum bulb load before installing.',
      es: 'No actúa como repetidor mesh; revise la carga mínima de la lámpara antes de instalar.',
    },
  },
  {
    id: 'plug-matter',
    name: {
      pt: 'Tomada inteligente com medição de energia local',
      en: 'Smart Plug with Local Energy Monitoring',
      es: 'Enchufe inteligente con medición de energía local',
    },
    category: 'tomada',
    power: 'Rede elétrica',
    protocol: 'Matter / Thread',
    meshRouter: true,
    localSupport: 'Matter Server + Thread Border Router',
    note: {
      pt: 'Exige IPv6 local ativo na LAN e mede consumo em watts em tempo real.',
      en: 'Requires local IPv6 enabled on LAN and reports real-time wattage locally.',
      es: 'Requiere IPv6 local activo en la LAN y mide el consumo en vatios en tiempo real.',
    },
  },
]

const CHECKLIST_PROFILES: Record<
  'iniciante' | 'casa' | 'avancado',
  {
    label: Record<Locale, string>
    tagline: Record<Locale, string>
    items: Record<Locale, string[]>
  }
> = {
  iniciante: {
    label: { pt: 'Iniciante', en: 'Beginner', es: 'Principiante' },
    tagline: {
      pt: 'Primeiro mini PC ou servidor doméstico',
      en: 'First mini PC or home server',
      es: 'Primer mini PC o servidor casero',
    },
    items: {
      pt: [
        'Usar senha única de 16+ caracteres gerada em cofre de senhas para o painel e SSH.',
        'Desativar login por senha no SSH e usar apenas chave pública Ed25519.',
        'Manter o servidor acessível somente na rede interna, sem abrir portas no roteador.',
        'Ativar atualizações de segurança do sistema operacional e revisar mensalmente.',
        'Configurar backup automático do único serviço ativo em disco externo separado.',
        'Executar um teste real de restauração de arquivo antes de instalar o segundo serviço.',
      ],
      en: [
        'Use a unique 16+ character password from a password manager for admin panels and SSH.',
        'Disable SSH password login and use Ed25519 public keys only.',
        'Keep services restricted to your local network with zero forwarded router ports.',
        'Enable OS security updates and run a short monthly maintenance check.',
        'Configure automated backups to a separate external drive.',
        'Run one real file restore test before adding your second service.',
      ],
      es: [
        'Usar una contraseña única de 16+ caracteres desde un gestor para paneles y SSH.',
        'Desactivar el inicio de sesión con contraseña en SSH y usar solo llaves Ed25519.',
        'Mantener el servidor accesible solo en red local sin abrir puertos en el router.',
        'Activar actualizaciones de seguridad del sistema y revisar mensualmente.',
        'Configurar copias automáticas en un disco externo separado.',
        'Realizar una prueba real de restauración de archivos antes de sumar otro servicio.',
      ],
    },
  },
  casa: {
    label: { pt: 'Casa conectada', en: 'Connected home', es: 'Hogar conectado' },
    tagline: {
      pt: 'NAS + Home Assistant + família',
      en: 'NAS + Home Assistant + family',
      es: 'NAS + Home Assistant + familia',
    },
    items: {
      pt: [
        'Separar dispositivos IoT e rede de convidados da rede principal dos computadores.',
        'Ativar autenticação em duas etapas (2FA) no Home Assistant, NAS e cofre de senhas.',
        'Configurar acesso remoto via VPN privada (WireGuard/Tailscale) sem expor porta 8123.',
        'Aplicar regra de backup 3-2-1: NAS, disco externo e cópia criptografada fora de casa.',
        'Documentar IP fixo, portas, volumes Docker e recuperação em folha acessível à família.',
        'Testar o Home Assistant com o cabo WAN desconectado para validar operação 100% local.',
      ],
      en: [
        'Isolate IoT devices and guest Wi-Fi from main family computers.',
        'Enable 2FA on Home Assistant, NAS and password vault accounts.',
        'Set up private VPN remote access (WireGuard/Tailscale) instead of exposing port 8123.',
        'Apply the 3-2-1 backup rule: NAS, external disk and encrypted off-site copy.',
        'Document static IPs, ports and recovery steps on a one-page family sheet.',
        'Test Home Assistant with the WAN cable unplugged to verify 100% local operation.',
      ],
      es: [
        'Separar dispositivos IoT y red de invitados de las computadoras principales.',
        'Activar autenticación en dos pasos (2FA) en Home Assistant, NAS y gestor de contraseñas.',
        'Configurar acceso remoto por VPN privada (WireGuard/Tailscale) sin exponer el puerto 8123.',
        'Aplicar la regla 3-2-1: NAS, disco externo y copia cifrada fuera de casa.',
        'Documentar IPs fijas, puertos y pasos de recuperación en una hoja familiar.',
        'Probar Home Assistant con el cable WAN desconectado para validar operación 100% local.',
      ],
    },
  },
  avancado: {
    label: { pt: 'Avançado', en: 'Advanced', es: 'Avanzado' },
    tagline: {
      pt: 'Múltiplos serviços, VLANs e alertas',
      en: 'Multi-service, VLANs and alerts',
      es: 'Múltiples servicios, VLANs y alertas',
    },
    items: {
      pt: [
        'Isolar segmentos por VLAN (Principal, Lab/Serviços, IoT e Convidados) com firewall explícito.',
        'Rodar proxy reverso interno com TLS e acesso externo restrito a VPN autenticada.',
        'Configurar alertas de saúde SMART dos discos, espaço livre e falha em backups.',
        'Manter snapshots automatizados antes de cada janela mensal de atualização.',
        'Guardar chaves de recuperação de criptografia e 2FA em meio físico seguro fora do servidor.',
        'Agendar revisão trimestral de logs, portas abertas, usuários e restauração em ambiente limpo.',
      ],
      en: [
        'Segment Main, Lab, IoT and Guest traffic with explicit VLAN firewall rules.',
        'Run an internal TLS reverse proxy with external access restricted to authenticated VPN.',
        'Configure automated SMART health, disk-space and backup-failure alerts.',
        'Take automated VM/container snapshots before every monthly update window.',
        'Store encryption and 2FA recovery keys offline in a secure physical location.',
        'Schedule quarterly reviews of logs, open ports, users and clean-room restores.',
      ],
      es: [
        'Segmentar red Principal, Lab, IoT e Invitados por VLAN con reglas explícitas.',
        'Usar proxy inverso interno con TLS y acceso externo solo por VPN autenticada.',
        'Configurar alertas automáticas de salud SMART, espacio libre y fallos de copia.',
        'Crear snapshots automatizados antes de cada ventana mensual de actualización.',
        'Guardar llaves de recuperación de cifrado y 2FA fuera de línea en lugar seguro.',
        'Programar revisión trimestral de logs, puertos abiertos, usuarios y restauraciones.',
      ],
    },
  },
}

function ZigbeeComparatorMuse({ locale }: { locale: Locale }) {
  const [catFilter, setCatFilter] = useState<string>('todos')
  const [powerFilter, setPowerFilter] = useState<string>('todos')
  const [selectedId, setSelectedId] = useState<string>(ZIGBEE_DATASET[0].id)
  const [copied, setCopied] = useState(false)

  const filtered = useMemo(
    () =>
      ZIGBEE_DATASET.filter((item) => {
        if (catFilter !== 'todos' && item.category !== catFilter) return false
        if (powerFilter !== 'todos' && item.power !== powerFilter) return false
        return true
      }),
    [catFilter, powerFilter],
  )

  const activeItem = filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? ZIGBEE_DATASET[0]

  const copyLabel = locale === 'en' ? 'Copy comparison' : locale === 'es' ? 'Copiar comparativa' : 'Copiar comparativo'
  const copiedLabel = locale === 'en' ? 'Summary copied' : locale === 'es' ? 'Resumen copiado' : 'Resumo copiado'

  const summaryText = useMemo(() => {
    const header =
      locale === 'en'
        ? `Local Smart Home Comparator (${filtered.length} matching devices):`
        : locale === 'es'
          ? `Comparador Hogar Local (${filtered.length} dispositivos encontrados):`
          : `Comparador Automação Local (${filtered.length} dispositivos filtrados):`
    const lines = filtered.map(
      (item) =>
        `- ${item.name[locale]} | ${item.protocol} | ${item.power} | ${item.localSupport}${item.id === activeItem.id ? ' <-' : ''}`,
    )
    return [header, ...lines].join('\n')
  }, [filtered, locale, activeItem.id])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  const catLabels: Array<[string, string]> = [
    ['todos', locale === 'en' ? 'All' : locale === 'es' ? 'Todos' : 'Todos'],
    ['coordenador', locale === 'en' ? 'Coordinators' : locale === 'es' ? 'Coordinadores' : 'Coordenadores'],
    ['sensor', locale === 'en' ? 'Sensors' : locale === 'es' ? 'Sensores' : 'Sensores'],
    ['interruptor', locale === 'en' ? 'Switches' : locale === 'es' ? 'Interruptores' : 'Interruptores'],
    ['tomada', locale === 'en' ? 'Smart plugs' : locale === 'es' ? 'Enchufes' : 'Tomadas'],
  ]

  const powerLabels: Array<[string, string]> = [
    ['todos', locale === 'en' ? 'Any power' : locale === 'es' ? 'Cualquiera' : 'Todas'],
    ['Rede elétrica', locale === 'en' ? 'Mains (AC)' : locale === 'es' ? 'Corriente' : 'Rede elétrica'],
    ['Bateria', locale === 'en' ? 'Battery' : locale === 'es' ? 'Batería' : 'Bateria'],
    ['USB', 'USB'],
  ]

  return (
    <div>
      <div className="pg-tool-workspace">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Filter devices' : locale === 'es' ? 'Filtrar dispositivos' : 'Filtrar dispositivos'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Compare local Zigbee, Thread and Matter gear with zero cloud dependency.'
              : locale === 'es'
                ? 'Compare equipos Zigbee, Thread y Matter 100% locales sin depender de la nube.'
                : 'Filtre equipamentos Zigbee, Thread e Matter 100% locais sem depender de nuvem.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Category' : locale === 'es' ? 'Categoría' : 'Categoria'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {catLabels.map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setCatFilter(val)}
                  className={catFilter === val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Power source' : locale === 'es' ? 'Alimentación' : 'Alimentação'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {powerLabels.map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPowerFilter(val)}
                  className={powerFilter === val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-inset-summary">
            <div className="pg-inset-summary-label">
              <strong>{locale === 'en' ? 'Matching devices' : locale === 'es' ? 'Equipos encontrados' : 'Dispositivos exibidos'}</strong>
              <span>{locale === 'en' ? '100% local support' : locale === 'es' ? 'Soporte 100% local' : 'suporte 100% local'}</span>
            </div>
            <span className="pg-inset-summary-value">{filtered.length}</span>
          </div>
        </section>

        <section aria-live="polite">
          <div className="pg-results-header">
            <h2>
              {locale === 'en' ? 'Select a device to inspect' : locale === 'es' ? 'Seleccione un dispositivo' : 'Toque em um dispositivo para ver detalhes'}
            </h2>
          </div>

          <div className="pg-cards-grid">
            {filtered.map((item) => {
              const isSelected = item.id === activeItem.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={isSelected ? 'pg-option-card is-selected' : 'pg-option-card'}
                >
                  <div className="pg-option-head">
                    <div>
                      <span className="pg-option-name">{item.name[locale]}</span>
                      <span className="pg-option-tagline">{item.localSupport}</span>
                    </div>
                    <span className={item.meshRouter ? 'pg-badge pg-badge-teal-soft' : 'pg-badge pg-badge-muted'}>
                      {item.meshRouter ? 'Mesh Router' : 'End Device'}
                    </span>
                  </div>
                  <div className="pg-spec-list">
                    <div className="pg-spec-row">
                      <span>{locale === 'en' ? 'Protocol' : locale === 'es' ? 'Protocolo' : 'Protocolo'}</span>
                      <strong>{item.protocol}</strong>
                    </div>
                    <div className="pg-spec-row">
                      <span>{locale === 'en' ? 'Power' : locale === 'es' ? 'Energía' : 'Alimentação'}</span>
                      <strong>{item.power}</strong>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <div className="pg-context-row">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'How to use this pick' : locale === 'es' ? 'Cómo evaluar esta opción' : 'Como ler essa escolha'}
          </h2>
          <p className="pg-tool-card-sub">{activeItem.name[locale]}</p>
          <div className="pg-verdict-box">
            <strong>{activeItem.protocol}</strong> ({activeItem.localSupport}): {activeItem.note[locale]}
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Summary to save or share' : locale === 'es' ? 'Resumen para compartir' : 'Resumo para guardar ou compartilhar'}
          </h2>
          <textarea readOnly value={summaryText} className="pg-summary-textarea" />
          <button type="button" onClick={handleCopy} className="pg-btn-teal">
            {copied ? copiedLabel : copyLabel}
          </button>
        </section>
      </div>
    </div>
  )
}

function SecurityChecklistMuse({ locale }: { locale: Locale }) {
  const [profile, setProfile] = useState<'iniciante' | 'casa' | 'avancado'>('casa')
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)

  const currentProfile = CHECKLIST_PROFILES[profile]
  const items = currentProfile.items[locale]
  const completed = items.filter((_, idx) => checkedMap[`${profile}:${idx}`]).length
  const pct = Math.round((completed / items.length) * 100)

  const summaryText = useMemo(() => {
    const header = `Checklist PratiGuide (${currentProfile.label[locale]} - ${completed}/${items.length}):`
    const lines = items.map((item, idx) => `${checkedMap[`${profile}:${idx}`] ? '[x]' : '[ ]'} ${item}`)
    return [header, ...lines].join('\n')
  }, [currentProfile, locale, completed, items, checkedMap, profile])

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
            {locale === 'en' ? 'Choose your setup profile' : locale === 'es' ? 'Elija su perfil' : 'Escolha seu perfil'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Check off each security step or print a PDF sheet for your desk.'
              : locale === 'es'
                ? 'Marque cada paso de seguridad o imprima en PDF para tenerlo a mano.'
                : 'Marque cada etapa concluída ou imprima em PDF para deixar na bancada.'}
          </p>

          <div style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
            {(['iniciante', 'casa', 'avancado'] as const).map((key) => {
              const p = CHECKLIST_PROFILES[key]
              const isSelected = profile === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setProfile(key)}
                  className={isSelected ? 'pg-option-card is-selected' : 'pg-option-card'}
                  style={{ padding: 14 }}
                >
                  <div className="pg-option-head" style={{ marginBottom: 0 }}>
                    <div>
                      <span className="pg-option-name">{p.label[locale]}</span>
                      <span className="pg-option-tagline">{p.tagline[locale]}</span>
                    </div>
                    {isSelected ? (
                      <span className="pg-badge pg-badge-selected">
                        {locale === 'en' ? 'Active' : locale === 'es' ? 'Activo' : 'Ativo'}
                      </span>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="pg-inset-summary" style={{ marginBottom: 14 }}>
            <div className="pg-inset-summary-label">
              <strong>{locale === 'en' ? 'Progress' : locale === 'es' ? 'Progreso' : 'Progresso'}</strong>
              <span>{completed} / {items.length}</span>
            </div>
            <span className="pg-inset-summary-value">{pct}%</span>
          </div>

          <div className="pg-progress-track" aria-hidden="true">
            <div className="pg-progress-fill" style={{ width: `${pct}%` }} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
            <button type="button" className="pg-btn-outline" onClick={() => window.print()}>
              {locale === 'en' ? 'Print / Save PDF' : locale === 'es' ? 'Imprimir / PDF' : 'Imprimir / Salvar PDF'}
            </button>
          </div>
        </section>

        <section aria-live="polite">
          <div className="pg-results-header">
            <h2>{currentProfile.label[locale]}</h2>
          </div>

          <div className="pg-check-list">
            {items.map((item, idx) => {
              const key = `${profile}:${idx}`
              const done = Boolean(checkedMap[key])
              return (
                <label key={key} className={done ? 'pg-check-item is-done' : 'pg-check-item'}>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }))}
                  />
                  <span>{item}</span>
                </label>
              )
            })}
          </div>
        </section>
      </div>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Copyable checklist summary' : locale === 'es' ? 'Resumen copiable' : 'Resumo copiável do checklist'}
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
              ? 'Copy checklist'
              : locale === 'es'
                ? 'Copiar checklist'
                : 'Copiar checklist'}
        </button>
      </section>
    </div>
  )
}

export function InteractiveToolClient({
  type,
  locale,
}: {
  type: 'calculator' | 'comparator' | 'checklist'
  locale: Locale
}) {
  if (type === 'calculator') {
    return <NasRaidCalculatorClient locale={locale} />
  }
  if (type === 'comparator') {
    return <ZigbeeComparatorMuse locale={locale} />
  }
  return <SecurityChecklistMuse locale={locale} />
}

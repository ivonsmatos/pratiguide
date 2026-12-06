'use client'

import { useMemo, useState } from 'react'

type Locale = 'pt' | 'en' | 'es'

type ZigbeeItem = {
  name: string
  category: 'coordenador' | 'sensor' | 'interruptor' | 'tomada'
  power: 'USB' | 'Bateria' | 'Rede elétrica'
  protocol: 'Zigbee 3.0' | 'Matter / Thread' | 'Zigbee / Thread'
  localSupport: string
  note: string
}

const ZIGBEE_DATASET: ZigbeeItem[] = [
  {
    name: 'Coordenador USB Zigbee 3.0 (chip EFR32MG21)',
    category: 'coordenador',
    power: 'USB',
    protocol: 'Zigbee / Thread',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Use com cabo extensor USB 2.0 longe de portas USB 3.0.',
  },
  {
    name: 'Coordenador Zigbee via Ethernet PoE (chip CC2652P)',
    category: 'coordenador',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Permite posicionar o rádio no centro da casa fora do rack.',
  },
  {
    name: 'Sensor de presença mmWave + luminosidade',
    category: 'sensor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Detecta pessoa parada em escritório ou sala sem apagar a luz.',
  },
  {
    name: 'Sensor de abertura de porta e janela compacto',
    category: 'sensor',
    power: 'Bateria',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Baixo consumo; confira disponibilidade de bateria CR2032 ou AAA.',
  },
  {
    name: 'Sensor de vazamento de água local',
    category: 'sensor',
    power: 'Bateria',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Ideal embaixo da pia, máquina de lavar e caixa de água.',
  },
  {
    name: 'Interruptor de parede com fio neutro (repetidor mesh)',
    category: 'interruptor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Atua como roteador mesh e mantém o acionamento físico na parede.',
  },
  {
    name: 'Módulo relé embutido sem neutro (fim de linha)',
    category: 'interruptor',
    power: 'Rede elétrica',
    protocol: 'Zigbee 3.0',
    localSupport: 'ZHA e Zigbee2MQTT',
    note: 'Não atua como repetidor mesh; exige conferir carga mínima da lâmpada.',
  },
  {
    name: 'Tomada inteligente com medição de energia local',
    category: 'tomada',
    power: 'Rede elétrica',
    protocol: 'Matter / Thread',
    localSupport: 'Matter Server + Thread Border Router',
    note: 'Exige IPv6 local ativo na LAN e mede consumo em tempo real.',
  },
]

const CHECKLIST_PROFILES = {
  iniciante: {
    label: 'Iniciante (primeiro servidor ou mini PC)',
    items: [
      'Usar senha única de 16+ caracteres gerada em cofre de senhas para o painel e SSH.',
      'Desativar login por senha no SSH e usar apenas chave pública.',
      'Manter o servidor acessível somente na rede interna, sem abrir portas no roteador.',
      'Ativar atualizações de segurança do sistema operacional e revisar mensalmente.',
      'Configurar backup automático do único serviço ativo em disco externo separado.',
      'Executar um teste real de restauração de arquivo antes de instalar o segundo serviço.',
    ],
  },
  casa: {
    label: 'Casa conectada (NAS + Home Assistant + família)',
    items: [
      'Separar dispositivos IoT e rede de convidados da rede principal dos computadores da família.',
      'Ativar autenticação em duas etapas (2FA) no Home Assistant, NAS e cofre de senhas.',
      'Configurar acesso remoto via VPN privada em vez de expor a porta 8123 na internet.',
      'Aplicar regra de backup 3-2-1: cópia no NAS, cópia em disco externo e cópia criptografada fora de casa.',
      'Documentar IP fixo, portas, volumes Docker e passo de recuperação em folha acessível à família.',
      'Testar o Home Assistant com o cabo WAN desconectado para validar operação 100% local.',
    ],
  },
  avancado: {
    label: 'Avançado (múltiplos serviços, VLANs e monitoramento)',
    items: [
      'Isolar segmentos por VLAN (Principal, Lab/Serviços, IoT e Convidados) com regras explícitas de firewall.',
      'Rodar proxy reverso interno com certificados TLS e acesso externo restrito a VPN ou túnel autenticado.',
      'Configurar alertas de saúde SMART dos discos, espaço livre e falha em tarefas de backup.',
      'Manter snapshots automatizados antes de cada janela mensal de atualização de contêineres.',
      'Guardar chaves de recuperação de criptografia e 2FA em meio físico seguro fora do servidor.',
      'Agendar revisão trimestral de logs, portas abertas, usuários ativos e restauração completa em ambiente limpo.',
    ],
  },
}

export function InteractiveToolClient({
  type,
  locale,
}: {
  type: 'calculator' | 'comparator' | 'checklist'
  locale: Locale
}) {
  if (type === 'calculator') return <NasRaidCalculator locale={locale} />
  if (type === 'comparator') return <ZigbeeComparator locale={locale} />
  return <SecurityChecklistGenerator locale={locale} />
}

function NasRaidCalculator({ locale }: { locale: Locale }) {
  const [diskCount, setDiskCount] = useState(4)
  const [diskSizeTb, setDiskSizeTb] = useState(4)
  const [raid, setRaid] = useState<'0' | '1' | '5' | '6' | '10'>('5')

  const result = useMemo(() => {
    const raw = diskCount * diskSizeTb
    let usable = 0
    let faultTolerance = ''
    let warning = ''

    if (raid === '0') {
      usable = raw
      faultTolerance = '0 discos (qualquer falha perde todo o arranjo)'
      warning = 'RAID 0 não oferece redundância. Nunca use sem backup completo fora do NAS.'
    } else if (raid === '1') {
      usable = diskSizeTb
      faultTolerance = `${Math.max(0, diskCount - 1)} disco(s) em espelho`
      warning = 'Indicado para 2 discos. Acima de 2 discos, RAID 5, 6 ou 10 costuma aproveitar melhor o espaço.'
    } else if (raid === '5') {
      if (diskCount < 3) {
        warning = 'RAID 5 exige no mínimo 3 discos.'
      } else {
        usable = (diskCount - 1) * diskSizeTb
        faultTolerance = '1 disco'
      }
    } else if (raid === '6') {
      if (diskCount < 4) {
        warning = 'RAID 6 exige no mínimo 4 discos.'
      } else {
        usable = (diskCount - 2) * diskSizeTb
        faultTolerance = '2 discos simultâneos'
      }
    } else if (raid === '10') {
      if (diskCount < 4 || diskCount % 2 !== 0) {
        warning = 'RAID 10 exige número par de discos, no mínimo 4.'
      } else {
        usable = (diskCount / 2) * diskSizeTb
        faultTolerance = '1 disco por par espelhado'
      }
    }

    const overhead = Math.max(0, raw - usable)
    const usableTiB = +(usable * 0.9095).toFixed(2)
    return { raw, usable, usableTiB, overhead, faultTolerance, warning }
  }, [diskCount, diskSizeTb, raid])

  const heading =
    locale === 'en'
      ? 'Calculate usable NAS and RAID capacity'
      : locale === 'es'
        ? 'Calcula la capacidad útil de NAS y RAID'
        : 'Calcule a capacidade útil do seu NAS e RAID'

  return (
    <section className="tool-widget" aria-label={heading}>
      <h2>{heading}</h2>
      <div className="tool-controls">
        <label>
          <span>Quantidade de discos ({diskCount})</span>
          <input
            type="range"
            min={2}
            max={12}
            value={diskCount}
            onChange={(e) => setDiskCount(Number(e.target.value))}
          />
        </label>
        <label>
          <span>Tamanho de cada disco (TB)</span>
          <select value={diskSizeTb} onChange={(e) => setDiskSizeTb(Number(e.target.value))}>
            {[1, 2, 4, 6, 8, 10, 12, 16, 18, 20, 22, 24].map((tb) => (
              <option key={tb} value={tb}>
                {tb} TB
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Nível de RAID</span>
          <select value={raid} onChange={(e) => setRaid(e.target.value as '0' | '1' | '5' | '6' | '10')}>
            <option value="0">RAID 0 (desempenho, sem proteção)</option>
            <option value="1">RAID 1 (espelhamento)</option>
            <option value="5">RAID 5 (paridade simples)</option>
            <option value="6">RAID 6 (paridade dupla)</option>
            <option value="10">RAID 10 (espelho + faixa)</option>
          </select>
        </label>
      </div>

      {result.warning ? <p className="callout callout-warning">{result.warning}</p> : null}

      <div className="tool-metrics">
        <div>
          <span>Capacidade bruta</span>
          <strong>{result.raw} TB</strong>
        </div>
        <div>
          <span>Capacidade útil estimada</span>
          <strong>
            {result.usable} TB (~{result.usableTiB} TiB)
          </strong>
        </div>
        <div>
          <span>Espaço para paridade / espelho</span>
          <strong>{result.overhead} TB</strong>
        </div>
        <div>
          <span>Tolerância a falhas</span>
          <strong>{result.faultTolerance || 'Configuração inválida'}</strong>
        </div>
      </div>
      <p className="tool-note">
        Lembrete técnico: RAID mantém o NAS no ar se um disco falhar, mas não substitui backup externo contra exclusão acidental, ransomware ou falha elétrica.
      </p>
    </section>
  )
}

function ZigbeeComparator({ locale }: { locale: Locale }) {
  const [category, setCategory] = useState<string>('todos')
  const [power, setPower] = useState<string>('todos')

  const filtered = useMemo(
    () =>
      ZIGBEE_DATASET.filter(
        (item) =>
          (category === 'todos' || item.category === category) &&
          (power === 'todos' || item.power === power),
      ),
    [category, power],
  )

  const title =
    locale === 'en'
      ? 'Filter local Zigbee and Thread devices'
      : locale === 'es'
        ? 'Filtra dispositivos locales Zigbee y Thread'
        : 'Filtre dispositivos locais Zigbee, Thread e Matter'

  return (
    <section className="tool-widget" aria-label={title}>
      <h2>{title}</h2>
      <div className="tool-controls">
        <label>
          <span>Tipo de dispositivo</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="todos">Todos os tipos</option>
            <option value="coordenador">Coordenador</option>
            <option value="sensor">Sensor</option>
            <option value="interruptor">Interruptor / relé</option>
            <option value="tomada">Tomada</option>
          </select>
        </label>
        <label>
          <span>Alimentação</span>
          <select value={power} onChange={(e) => setPower(e.target.value)}>
            <option value="todos">Todas</option>
            <option value="USB">USB</option>
            <option value="Bateria">Bateria</option>
            <option value="Rede elétrica">Rede elétrica</option>
          </select>
        </label>
      </div>

      <div className="prose">
        <table>
          <thead>
            <tr>
              <th>Dispositivo</th>
              <th>Alimentação</th>
              <th>Protocolo</th>
              <th>Integração local</th>
              <th>Observação prática</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.power}</td>
                <td>{item.protocol}</td>
                <td>{item.localSupport}</td>
                <td>{item.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tool-note">
        Conferência de arquitetura local: 2026-12-06. Antes da compra, confirme o modelo exato na lista de compatibilidade do ZHA, Zigbee2MQTT ou Matter Server.
      </p>
    </section>
  )
}

function SecurityChecklistGenerator({ locale }: { locale: Locale }) {
  const [profile, setProfile] = useState<keyof typeof CHECKLIST_PROFILES>('iniciante')
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  const active = CHECKLIST_PROFILES[profile]
  const completedCount = active.items.filter((_, idx) => checked[`${profile}-${idx}`]).length

  const title =
    locale === 'en'
      ? 'Build your homelab security checklist'
      : locale === 'es'
        ? 'Genera tu checklist de seguridad para homelab'
        : 'Gere seu checklist prático de segurança do homelab'

  return (
    <section className="tool-widget" aria-label={title}>
      <h2>{title}</h2>
      <div className="tool-controls">
        <label>
          <span>Perfil do seu ambiente</span>
          <select
            value={profile}
            onChange={(e) => setProfile(e.target.value as keyof typeof CHECKLIST_PROFILES)}
          >
            {Object.entries(CHECKLIST_PROFILES).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="tool-progress">
          <span>Progresso atual</span>
          <strong>
            {completedCount} de {active.items.length} itens concluídos
          </strong>
        </div>
      </div>

      <ul className="checklist-list">
        {active.items.map((item, idx) => {
          const key = `${profile}-${idx}`
          return (
            <li key={key}>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(checked[key])}
                  onChange={() => setChecked((prev) => ({ ...prev, [key]: !prev[key] }))}
                />
                <span>{item}</span>
              </label>
            </li>
          )
        })}
      </ul>

      <div className="tool-actions">
        <button type="button" onClick={() => window.print()}>
          Imprimir ou salvar em PDF
        </button>
      </div>
    </section>
  )
}

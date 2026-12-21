import type { Locale } from './site'

// === 1. Paint Calculator ===
export type PaintInput = {
  areaM2: number
  openingsM2: number
  coats: number
  coverageM2PerL: number
  wastePct: number
}

export type PaintCanPlan = {
  cans18L: number
  cans36L: number
  cans09L: number
  totalBoughtL: number
  leftoverL: number
}

export type PaintResult = {
  netAreaM2: number
  totalPaintedAreaM2: number
  litersExact: number
  litersRecommended: number
  canPlan: PaintCanPlan
}

export function computeCanPlan(litersNeeded: number): PaintCanPlan {
  const safe = Math.max(0, litersNeeded)
  if (safe === 0) {
    return { cans18L: 0, cans36L: 0, cans09L: 0, totalBoughtL: 0, leftoverL: 0 }
  }
  // Optimize combination of 18 L, 3.6 L, and 0.9 L cans to minimize excess
  let best: PaintCanPlan | null = null
  const max18 = Math.ceil(safe / 18) + 1
  for (let c18 = 0; c18 <= max18; c18++) {
    const remAfter18 = Math.max(0, safe - c18 * 18)
    const max36 = Math.ceil(remAfter18 / 3.6) + 1
    for (let c36 = 0; c36 <= Math.min(max36, 6); c36++) {
      const remAfter36 = Math.max(0, remAfter18 - c36 * 3.6)
      const c09 = remAfter36 > 0 ? Math.ceil(remAfter36 / 0.9) : 0
      const total = Number((c18 * 18 + c36 * 3.6 + c09 * 0.9).toFixed(2))
      if (total + 1e-6 < safe) continue
      const leftover = Number((total - safe).toFixed(2))
      const totalCans = c18 + c36 + c09
      if (
        !best ||
        leftover < best.leftoverL - 0.05 ||
        (Math.abs(leftover - best.leftoverL) <= 0.05 &&
          totalCans < best.cans18L + best.cans36L + best.cans09L)
      ) {
        best = { cans18L: c18, cans36L: c36, cans09L: c09, totalBoughtL: total, leftoverL: leftover }
      }
    }
  }
  return (
    best ?? {
      cans18L: Math.ceil(safe / 18),
      cans36L: 0,
      cans09L: 0,
      totalBoughtL: Math.ceil(safe / 18) * 18,
      leftoverL: Number((Math.ceil(safe / 18) * 18 - safe).toFixed(2)),
    }
  )
}

export function calculatePaint(input: PaintInput): PaintResult {
  const area = Math.max(1, Number.isFinite(input.areaM2) ? input.areaM2 : 40)
  const openings = Math.max(0, Number.isFinite(input.openingsM2) ? input.openingsM2 : 0)
  const coats = Math.min(4, Math.max(1, Math.floor(input.coats || 2)))
  const coverage = Math.max(2, Number.isFinite(input.coverageM2PerL) ? input.coverageM2PerL : 10)
  const wastePct = Math.min(30, Math.max(0, Number.isFinite(input.wastePct) ? input.wastePct : 10))

  const netAreaM2 = Math.max(0, area - openings)
  const totalPaintedAreaM2 = netAreaM2 * coats
  const litersExact = totalPaintedAreaM2 / coverage
  const litersRecommended = litersExact * (1 + wastePct / 100)
  const canPlan = computeCanPlan(litersRecommended)

  return {
    netAreaM2,
    totalPaintedAreaM2,
    litersExact,
    litersRecommended,
    canPlan,
  }
}

// === 2. Stingless Bee Hive Calculator ===
export type BeeSpeciesId =
  | 'jatai'
  | 'mirim'
  | 'irai'
  | 'mandacaia'
  | 'jandaira'
  | 'urucu-nordestina'
  | 'urucu-amarela'

export type ClimateType = 'quente' | 'ameno' | 'frio'
export type SpaceType = 'varanda' | 'quintal' | 'sitio'

export type BeeSpeciesSpec = {
  id: BeeSpeciesId
  name: Record<Locale, string>
  scientific: string
  inpaBaseCm: number
  inpaNestHeightCm: number
  inpaHoneyHeightCm: number
  nordestinaCm: [number, number, number] | null
  minWoodCm: number
  coldWoodCm: number
  balconyFriendly: boolean
  temperament: Record<Locale, string>
  regions: Record<Locale, string>
}

export const BEE_SPECIES_LIST: BeeSpeciesSpec[] = [
  {
    id: 'jatai',
    name: { pt: 'Jataí', en: 'Jatai', es: 'Jataí (Yateí)' },
    scientific: 'Tetragonisca angustula',
    inpaBaseCm: 12,
    inpaNestHeightCm: 7,
    inpaHoneyHeightCm: 5,
    nordestinaCm: null,
    minWoodCm: 2.0,
    coldWoodCm: 2.5,
    balconyFriendly: true,
    temperament: { pt: 'Muito mansa e pequena', en: 'Very gentle and tiny', es: 'Muy mansa y pequeña' },
    regions: { pt: 'Quase todo o Brasil', en: 'Most of Brazil & South America', es: 'Gran parte de Sudamérica' },
  },
  {
    id: 'mirim',
    name: { pt: 'Mirim-droriana', en: 'Mirim-droriana', es: 'Mirim-droriana' },
    scientific: 'Plebeia droryana',
    inpaBaseCm: 10,
    inpaNestHeightCm: 6,
    inpaHoneyHeightCm: 5,
    nordestinaCm: null,
    minWoodCm: 2.0,
    coldWoodCm: 2.5,
    balconyFriendly: true,
    temperament: { pt: 'Dócil e silenciosa', en: 'Gentle and quiet', es: 'Dócil y silenciosa' },
    regions: { pt: 'Sul, Sudeste e Centro-Oeste', en: 'South, Southeast & Center-West', es: 'Sur y Sudeste' },
  },
  {
    id: 'irai',
    name: { pt: 'Iraí', en: 'Irai', es: 'Iraí' },
    scientific: 'Nannotrigona testaceicornis',
    inpaBaseCm: 12,
    inpaNestHeightCm: 7,
    inpaHoneyHeightCm: 5,
    nordestinaCm: null,
    minWoodCm: 2.0,
    coldWoodCm: 2.5,
    balconyFriendly: true,
    temperament: { pt: 'Tímida e mansa', en: 'Shy and gentle', es: 'Tímida y mansa' },
    regions: { pt: 'Sudeste, Sul e parte do Nordeste', en: 'Southeast & South Brazil', es: 'Sudeste y Sur' },
  },
  {
    id: 'mandacaia',
    name: { pt: 'Mandaçaia', en: 'Mandacaia', es: 'Mandaçaia' },
    scientific: 'Melipona quadrifasciata',
    inpaBaseCm: 18,
    inpaNestHeightCm: 7,
    inpaHoneyHeightCm: 6,
    nordestinaCm: [45, 15, 15],
    minWoodCm: 3.0,
    coldWoodCm: 4.0,
    balconyFriendly: false,
    temperament: { pt: 'Mansa, porte médio', en: 'Gentle, medium size', es: 'Mansa, porte medio' },
    regions: { pt: 'Sul, Sudeste e Bahia', en: 'South, Southeast & Bahia', es: 'Sur, Sudeste y Bahía' },
  },
  {
    id: 'jandaira',
    name: { pt: 'Jandaíra', en: 'Jandaira', es: 'Jandaíra' },
    scientific: 'Melipona subnitida',
    inpaBaseCm: 16,
    inpaNestHeightCm: 7,
    inpaHoneyHeightCm: 5,
    nordestinaCm: [45, 12, 12],
    minWoodCm: 2.5,
    coldWoodCm: 3.0,
    balconyFriendly: false,
    temperament: { pt: 'Dócil, adaptada ao semiárido', en: 'Docile, semi-arid specialist', es: 'Dócil, adaptada al semiárido' },
    regions: { pt: 'Nordeste (Caatinga)', en: 'Northeast Brazil (Caatinga)', es: 'Nordeste (Caatinga)' },
  },
  {
    id: 'urucu-nordestina',
    name: { pt: 'Uruçu-nordestina', en: 'Northeastern Urucu', es: 'Uruçu del Nordeste' },
    scientific: 'Melipona scutellaris',
    inpaBaseCm: 20,
    inpaNestHeightCm: 8,
    inpaHoneyHeightCm: 6,
    nordestinaCm: [55, 15, 15],
    minWoodCm: 3.0,
    coldWoodCm: 3.5,
    balconyFriendly: false,
    temperament: { pt: 'Mansa, porte grande', en: 'Gentle, large species', es: 'Mansa, porte grande' },
    regions: { pt: 'Litoral e Zona da Mata do Nordeste', en: 'Coastal Northeast Brazil', es: 'Litoral del Nordeste' },
  },
  {
    id: 'urucu-amarela',
    name: { pt: 'Uruçu-amarela / Bugia', en: 'Yellow Urucu / Bugia', es: 'Uruçu Amarilla / Bugia' },
    scientific: 'Melipona mondury',
    inpaBaseCm: 20,
    inpaNestHeightCm: 8,
    inpaHoneyHeightCm: 7,
    nordestinaCm: [55, 16, 16],
    minWoodCm: 3.0,
    coldWoodCm: 4.0,
    balconyFriendly: false,
    temperament: { pt: 'Mansa, colônia populosa', en: 'Gentle, populous colony', es: 'Mansa, colonia populosa' },
    regions: { pt: 'Mata Atlântica (Sul e Sudeste)', en: 'Atlantic Forest (South/Southeast)', es: 'Bosque Atlántico' },
  },
]

export function calculateBeeHive(
  speciesId: BeeSpeciesId,
  climate: ClimateType,
  space: SpaceType,
) {
  const spec = BEE_SPECIES_LIST.find((s) => s.id === speciesId) ?? BEE_SPECIES_LIST[0]
  const woodCm = climate === 'frio' ? spec.coldWoodCm : spec.minWoodCm
  const nestVolumeL = Number(
    (((spec.inpaBaseCm * spec.inpaBaseCm * spec.inpaNestHeightCm * 2) / 1000)).toFixed(2),
  )
  const honeyVolumeL = Number(
    (((spec.inpaBaseCm * spec.inpaBaseCm * spec.inpaHoneyHeightCm) / 1000)).toFixed(2),
  )
  const externalBaseCm = Number((spec.inpaBaseCm + woodCm * 2).toFixed(1))
  const recommendedModel: 'INPA' | 'Nordestina' =
    climate === 'quente' &&
    space !== 'varanda' &&
    (spec.id === 'urucu-nordestina' || spec.id === 'jandaira')
      ? 'Nordestina'
      : 'INPA'

  const spaceSuitable = space !== 'varanda' || spec.balconyFriendly

  return {
    spec,
    woodCm,
    nestVolumeL,
    honeyVolumeL,
    externalBaseCm,
    recommendedModel,
    spaceSuitable,
  }
}

// === 3. Genealogy Citation & Historical Birth Year Calculator ===
export type RecordSourceType = 'cartorio' | 'igreja' | 'navio' | 'jornal'

export type CitationInput = {
  sourceType: RecordSourceType
  personName: string
  eventType: string
  eventDate: string
  place: string
  archive: string
  book: string
  page: string
  entry: string
  url: string
}

export function buildGenealogyCitation(input: CitationInput, locale: Locale): string {
  const clean = (v: string) => v.trim()
  const person = clean(input.personName) || (locale === 'en' ? 'Unnamed ancestor' : 'Ancestral')
  const place = clean(input.place) || (locale === 'en' ? 'Unknown location' : 'Local não informado')
  const archive = clean(input.archive)
  const eventType = clean(input.eventType)
  const date = clean(input.eventDate)
  const book = clean(input.book)
  const page = clean(input.page)
  const entry = clean(input.entry)
  const url = clean(input.url)

  const locParts: string[] = []
  if (book) locParts.push(locale === 'en' ? `Book ${book}` : `Livro ${book}`)
  if (page) locParts.push(locale === 'en' ? `p. ${page}` : `fl. ${page}`)
  if (entry) locParts.push(locale === 'en' ? `entry ${entry}` : `termo ${entry}`)

  const segments: string[] = []
  segments.push(place + (archive ? `, ${archive}` : ''))
  if (eventType) segments.push(`${eventType}: ${person}`)
  else segments.push(person)
  if (date) segments.push(date)
  if (locParts.length) segments.push(locParts.join(', '))
  if (url) segments.push(url)

  return `${segments.join('; ')}.`
}

export function calculateBirthYearRange(eventYear: number, ageYears: number) {
  const y = Math.min(2026, Math.max(1500, Math.floor(eventYear || 1920)))
  const age = Math.min(120, Math.max(0, Math.floor(ageYears || 25)))
  const exactMin = y - age - 1
  const exactMax = y - age
  const searchMin = exactMin - 2
  const searchMax = exactMax + 2
  return { eventYear: y, ageYears: age, exactMin, exactMax, searchMin, searchMax }
}

// === 4. Homelab Power Cost Calculator ===
export type HomelabPowerInput = {
  watts: number
  hoursPerDay: number
  ratePerKwh: number
  overheadPct: number
}

export type HomelabBenchmark = {
  id: 'minipc' | 'nas4' | 'oldpc' | 'rack'
  watts: number
  label: Record<Locale, string>
  kwhPerMonth: number
  costPerMonth: number
  costPerYear: number
  deltaYear: number
}

export type HomelabPowerResult = {
  effectiveWatts: number
  kwhPerDay: number
  kwhPerMonth: number
  kwhPerYear: number
  costPerDay: number
  costPerMonth: number
  costPerYear: number
  benchmarks: HomelabBenchmark[]
}

const HOMELAB_BENCHMARK_DEFS: Array<{
  id: HomelabBenchmark['id']
  watts: number
  label: Record<Locale, string>
}> = [
  {
    id: 'minipc',
    watts: 10,
    label: {
      pt: 'Mini PC Intel N100 (10 W)',
      en: 'Intel N100 Mini PC (10 W)',
      es: 'Mini PC Intel N100 (10 W)',
    },
  },
  {
    id: 'nas4',
    watts: 35,
    label: {
      pt: 'NAS 4 baias típico (35 W)',
      en: '4-Bay NAS typical (35 W)',
      es: 'NAS de 4 bahías típico (35 W)',
    },
  },
  {
    id: 'oldpc',
    watts: 85,
    label: {
      pt: 'PC desktop antigo (85 W)',
      en: 'Old desktop PC (85 W)',
      es: 'PC de escritorio antiguo (85 W)',
    },
  },
  {
    id: 'rack',
    watts: 180,
    label: {
      pt: 'Servidor rack / torre dual (180 W)',
      en: 'Rack / dual-socket server (180 W)',
      es: 'Servidor rack / torre (180 W)',
    },
  },
]

export function calculateHomelabPower(input: HomelabPowerInput): HomelabPowerResult {
  const watts = Math.min(3000, Math.max(1, Number.isFinite(input.watts) ? input.watts : 25))
  const hours = Math.min(24, Math.max(1, Number.isFinite(input.hoursPerDay) ? input.hoursPerDay : 24))
  const rate = Math.min(20, Math.max(0.01, Number.isFinite(input.ratePerKwh) ? input.ratePerKwh : 0.92))
  const overhead = Math.min(40, Math.max(0, Number.isFinite(input.overheadPct) ? input.overheadPct : 0))

  const effectiveWatts = watts * (1 + overhead / 100)
  const kwhPerDay = (effectiveWatts * hours) / 1000
  const kwhPerMonth = kwhPerDay * 30.4375
  const kwhPerYear = kwhPerDay * 365.25
  const costPerDay = kwhPerDay * rate
  const costPerMonth = kwhPerMonth * rate
  const costPerYear = kwhPerYear * rate

  const benchmarks: HomelabBenchmark[] = HOMELAB_BENCHMARK_DEFS.map((b) => {
    const bKwhDay = (b.watts * hours) / 1000
    const bKwhMonth = bKwhDay * 30.4375
    const bCostMonth = bKwhMonth * rate
    const bCostYear = bKwhDay * 365.25 * rate
    return {
      id: b.id,
      watts: b.watts,
      label: b.label,
      kwhPerMonth: bKwhMonth,
      costPerMonth: bCostMonth,
      costPerYear: bCostYear,
      deltaYear: bCostYear - costPerYear,
    }
  })

  return {
    effectiveWatts,
    kwhPerDay,
    kwhPerMonth,
    kwhPerYear,
    costPerDay,
    costPerMonth,
    costPerYear,
    benchmarks,
  }
}

// === 5. First 24h After Data Breach Action Plan ===
export type BreachLeakType =
  | 'password'
  | 'email_account'
  | 'card_bank'
  | 'cpf_id'
  | 'phone_sim'
  | 'social_whatsapp'

export type BreachTimeWindow = '15min' | '2h' | '24h' | '7d'

export type BreachActionStep = {
  id: string
  window: BreachTimeWindow
  priority: 'P0' | 'P1' | 'P2'
  triggers: BreachLeakType[]
  title: Record<Locale, string>
  detail: Record<Locale, string>
}

export const BREACH_ACTION_CATALOG: BreachActionStep[] = [
  {
    id: 'lock-card-bank',
    window: '15min',
    priority: 'P0',
    triggers: ['card_bank'],
    title: {
      pt: 'Bloqueie o cartão e reduza limites Pix/transferência',
      en: 'Freeze your card and lower bank transfer limits',
      es: 'Bloquee la tarjeta y reduzca los límites de transferencia',
    },
    detail: {
      pt: 'Abra o app do banco agora, bloqueie o cartão afetado (físico e virtual), reduza o limite diário e conteste qualquer lançamento estranho.',
      en: 'Open your banking app right now, freeze affected physical/virtual cards, lower transfer limits and dispute unknown charges.',
      es: 'Abra la app del banco ahora, bloquee tarjetas físicas/virtuales afectadas, baje límites diarios y reclame cargos desconocidos.',
    },
  },
  {
    id: 'secure-primary-email',
    window: '15min',
    priority: 'P0',
    triggers: ['email_account', 'password'],
    title: {
      pt: 'Troque a senha do e-mail principal e encerre todas as sessões',
      en: 'Change your primary email password and sign out all sessions',
      es: 'Cambie la contraseña del correo principal y cierre todas las sesiones',
    },
    detail: {
      pt: 'O e-mail controla a recuperação de quase todas as outras contas. Use uma senha única longa, revogue sessões ativas e cheque regras de encaminhamento ocultas.',
      en: 'Your primary email controls password resets everywhere else. Set a unique strong password, revoke active sessions and check hidden forwarding rules.',
      es: 'El correo controla la recuperación de casi todas las cuentas. Use una clave única larga, cierre sesiones y revise reglas de reenvío ocultas.',
    },
  },
  {
    id: 'call-carrier-sim',
    window: '15min',
    priority: 'P0',
    triggers: ['phone_sim'],
    title: {
      pt: 'Contate a operadora contra SIM swap e bloqueie o chip/IMEI',
      en: 'Contact your carrier to block SIM swap and lock the SIM/IMEI',
      es: 'Contacte a su operadora contra SIM swap y bloquee la SIM/IMEI',
    },
    detail: {
      pt: 'Se o sinal caiu do nada ou o celular foi perdido/roubado, peça bloqueio imediato do chip, ative senha de atendimento na operadora e bloqueie o aparelho remotamente.',
      en: 'If cell signal dropped unexpectedly or the phone was stolen, request immediate SIM lock, add a carrier port-out PIN and remotely lock the device.',
      es: 'Si perdió señal de golpe o le robaron el teléfono, pida bloqueo inmediato de la SIM, active PIN de portabilidad y bloquee el equipo remotamente.',
    },
  },
  {
    id: 'whatsapp-social-revoke',
    window: '15min',
    priority: 'P0',
    triggers: ['social_whatsapp'],
    title: {
      pt: 'Ative verificação em 2 etapas no WhatsApp/redes e avise contatos',
      en: 'Enable 2-step verification on WhatsApp/social and warn contacts',
      es: 'Active verificación en 2 pasos en WhatsApp/redes y avise a contactos',
    },
    detail: {
      pt: 'Desconecte aparelhos vinculados (WhatsApp Web), ative o PIN de confirmação em duas etapas e avise família/amigos para não fazerem transferências por mensagem.',
      en: 'Sign out linked devices (WhatsApp Web), enable the two-step PIN and warn family and friends not to send money based on messages.',
      es: 'Desconecte dispositivos vinculados, active el PIN de dos pasos y avise a familiares y amigos que no transfieran dinero por mensajes.',
    },
  },
  {
    id: 'rotate-reused-passwords',
    window: '2h',
    priority: 'P1',
    triggers: ['password', 'email_account', 'social_whatsapp'],
    title: {
      pt: 'Troque senhas repetidas em bancos, nuvem e compras',
      en: 'Rotate reused passwords across banking, cloud and shopping',
      es: 'Cambie contraseñas repetidas en bancos, nube y compras',
    },
    detail: {
      pt: 'Onde a mesma senha foi usada, substitua por uma senha única salva em um gerenciador (Bitwarden, 1Password, KeePassXC). Nunca reutilize a senha vazada.',
      en: 'Replace any reused password with a unique one stored in a password manager (Bitwarden, 1Password, KeePassXC). Never reuse the exposed password.',
      es: 'Reemplace cualquier clave repetida por una única en un gestor de contraseñas (Bitwarden, 1Password, KeePassXC).',
    },
  },
  {
    id: 'enable-app-2fa',
    window: '2h',
    priority: 'P1',
    triggers: ['password', 'email_account', 'card_bank', 'phone_sim', 'social_whatsapp'],
    title: {
      pt: 'Troque 2FA por SMS para aplicativo autenticador ou passkey',
      en: 'Move 2FA from SMS to an authenticator app or passkey',
      es: 'Cambie 2FA por SMS a una app autenticadora o passkey',
    },
    detail: {
      pt: 'Use TOTP (Aegis, Ente Auth, Google Authenticator) ou chave física/passkey nas contas críticas e guarde os códigos de recuperação offline.',
      en: 'Use TOTP (Aegis, Ente Auth, Google Authenticator) or passkeys/security keys on critical accounts and save backup codes offline.',
      es: 'Use TOTP (Aegis, Ente Auth, Google Authenticator) o passkeys en cuentas críticas y guarde los códigos de respaldo sin conexión.',
    },
  },
  {
    id: 'check-credit-registrato',
    window: '24h',
    priority: 'P1',
    triggers: ['cpf_id', 'card_bank'],
    title: {
      pt: 'Consulte contas/chaves abertas no seu documento e ative alertas',
      en: 'Freeze credit reports and check for unauthorized accounts',
      es: 'Revise reportes crediticios y cuentas abiertas a su nombre',
    },
    detail: {
      pt: 'No Brasil, consulte o Registrato (Banco Central) para ver contas, chaves Pix e empréstimos no seu CPF. Nos EUA/Europa, congele seu crédito (credit freeze).',
      en: 'Place a free credit freeze at major credit bureaus and review active bank accounts, loans or SIM lines opened under your ID.',
      es: 'Consulte su buró de crédito y verifique cuentas bancarias, préstamos o líneas telefónicas abiertas con su documento.',
    },
  },
  {
    id: 'file-report-evidence',
    window: '24h',
    priority: 'P2',
    triggers: ['cpf_id', 'card_bank', 'phone_sim'],
    title: {
      pt: 'Registre Boletim de Ocorrência e guarde protocolos/prints',
      en: 'File a police/identity report and archive case numbers',
      es: 'Registre una denuncia y guarde comprobantes y protocolos',
    },
    detail: {
      pt: 'Salve prints, horários, protocolos de atendimento do banco/operadora e registre B.O. online para se resguardar em contestações futuras.',
      en: 'Keep screenshots, timestamps, bank/carrier ticket numbers and an official identity theft report to back up future disputes.',
      es: 'Guarde capturas, horarios, números de reclamo del banco/operadora y denuncia formal para respaldar futuras disputas.',
    },
  },
  {
    id: 'audit-recovery-phishing',
    window: '7d',
    priority: 'P2',
    triggers: ['password', 'email_account', 'card_bank', 'cpf_id', 'phone_sim', 'social_whatsapp'],
    title: {
      pt: 'Monitore golpes direcionados (phishing) e revise extratos',
      en: 'Watch for targeted phishing and audit statements for 30 days',
      es: 'Vigile intentos de phishing dirigido y revise estados de cuenta',
    },
    detail: {
      pt: 'Após um vazamento, golpistas usam seus dados reais para parecerem legítimos por telefone, SMS ou WhatsApp. Desconfie de urgência e revise a fatura semanalmente.',
      en: 'After a breach, scammers use real leaked details to sound legitimate by phone, SMS or email. Verify directly via official apps and review statements weekly.',
      es: 'Tras una filtración, los estafadores usan datos reales para parecer legítimos. Verifique siempre en la app oficial y revise movimientos cada semana.',
    },
  },
]

export function buildBreach24hPlan(leakedItems: BreachLeakType[]) {
  const unique = Array.from(new Set(leakedItems))
  const steps = BREACH_ACTION_CATALOG.filter((step) =>
    step.triggers.some((t) => unique.includes(t)),
  )
  const hasCritical =
    unique.includes('card_bank') ||
    unique.includes('phone_sim') ||
    unique.includes('email_account')
  const severity: 'low' | 'moderate' | 'high' | 'critical' =
    unique.length === 0
      ? 'low'
      : hasCritical && unique.length >= 2
        ? 'critical'
        : hasCritical || unique.includes('cpf_id')
          ? 'high'
          : 'moderate'

  return {
    selectedCount: unique.length,
    severity,
    steps,
    countsByWindow: {
      '15min': steps.filter((s) => s.window === '15min').length,
      '2h': steps.filter((s) => s.window === '2h').length,
      '24h': steps.filter((s) => s.window === '24h').length,
      '7d': steps.filter((s) => s.window === '7d').length,
    },
  }
}

// === 6. Flooring & Tile Calculator ===
export type FlooringLayoutPattern = 'straight' | 'diagonal' | 'herringbone'

export type FlooringInput = {
  areaM2: number
  tileWidthCm: number
  tileLengthCm: number
  boxCoverageM2: number
  layoutPattern: FlooringLayoutPattern
  customWastePct?: number | null
}

export type FlooringResult = {
  netAreaM2: number
  wastePct: number
  totalAreaWithWasteM2: number
  tileAreaM2: number
  tilesNeeded: number
  boxesNeeded: number
  totalBoughtM2: number
  leftoverM2: number
  mortarKgPerM2: number
  mortarBags20kg: number
  groutKg: number
}

export function getDefaultFlooringWaste(pattern: FlooringLayoutPattern): number {
  if (pattern === 'diagonal') return 15
  if (pattern === 'herringbone') return 20
  return 10
}

export function calculateFlooring(input: FlooringInput): FlooringResult {
  const netAreaM2 = Math.min(50000, Math.max(1, Number.isFinite(input.areaM2) ? input.areaM2 : 25))
  const wCm = Math.min(300, Math.max(5, Number.isFinite(input.tileWidthCm) ? input.tileWidthCm : 60))
  const lCm = Math.min(300, Math.max(5, Number.isFinite(input.tileLengthCm) ? input.tileLengthCm : 60))
  const boxM2 = Math.min(20, Math.max(0.2, Number.isFinite(input.boxCoverageM2) ? input.boxCoverageM2 : 1.44))
  const wastePct =
    typeof input.customWastePct === 'number' && Number.isFinite(input.customWastePct)
      ? Math.min(35, Math.max(0, input.customWastePct))
      : getDefaultFlooringWaste(input.layoutPattern)

  const totalAreaWithWasteM2 = netAreaM2 * (1 + wastePct / 100)
  const tileAreaM2 = (wCm * lCm) / 10000
  const tilesNeeded = Math.ceil(totalAreaWithWasteM2 / tileAreaM2)
  const boxesNeeded = Math.ceil(totalAreaWithWasteM2 / boxM2)
  const totalBoughtM2 = Number((boxesNeeded * boxM2).toFixed(2))
  const leftoverM2 = Number(Math.max(0, totalBoughtM2 - totalAreaWithWasteM2).toFixed(2))

  // Large-format tiles (> 60 cm side) require double-buttering (~8 kg/m2 vs ~5 kg/m2)
  const maxSide = Math.max(wCm, lCm)
  const mortarKgPerM2 = maxSide > 60 ? 8 : 5
  const mortarBags20kg = Math.ceil((totalAreaWithWasteM2 * mortarKgPerM2) / 20)
  const groutRate = maxSide > 60 ? 0.25 : maxSide < 30 ? 0.6 : 0.4
  const groutKg = Number((totalAreaWithWasteM2 * groutRate).toFixed(1))

  return {
    netAreaM2,
    wastePct,
    totalAreaWithWasteM2,
    tileAreaM2,
    tilesNeeded,
    boxesNeeded,
    totalBoughtM2,
    leftoverM2,
    mortarKgPerM2,
    mortarBags20kg,
    groutKg,
  }
}

// === 7. Backup 3-2-1 Planner ===
export type Backup321Input = {
  dataSizeTb: number
  hasLocalBackup: boolean
  localMediumDiffers: boolean
  hasOffsiteBackup: boolean
  hasImmutableOrOffline: boolean
  testedRestoreRecently: boolean
}

export type Backup321Gap = {
  id: string
  rule: string
  title: Record<Locale, string>
  action: Record<Locale, string>
}

export function evaluateBackup321(input: Backup321Input) {
  const sizeTb = Math.min(500, Math.max(0.1, Number.isFinite(input.dataSizeTb) ? input.dataSizeTb : 2))
  const totalCopies = 1 + (input.hasLocalBackup ? 1 : 0) + (input.hasOffsiteBackup ? 1 : 0)
  const mediaTypesCount = input.hasLocalBackup && input.localMediumDiffers ? 2 : 1
  const offsiteCount = input.hasOffsiteBackup ? 1 : 0

  let score = 15
  if (input.hasLocalBackup) score += 25
  if (input.hasLocalBackup && input.localMediumDiffers) score += 10
  if (input.hasOffsiteBackup) score += 25
  if (input.hasImmutableOrOffline) score += 15
  if (input.testedRestoreRecently) score += 10

  const gaps: Backup321Gap[] = []
  if (!input.hasLocalBackup) {
    gaps.push({
      id: 'missing-local',
      rule: '3 cópias',
      title: {
        pt: 'Falta cópia local rápida (regra das 3 cópias)',
        en: 'Missing fast local backup copy (3 copies rule)',
        es: 'Falta copia local rápida (regla de 3 copias)',
      },
      action: {
        pt: 'Adicione um HD externo USB ou segundo NAS com backup automático (Restic, Borg ou Hyper Backup) para restaurar rápido sem depender de internet.',
        en: 'Add an external USB drive or second NAS with automated backups (Restic, Borg or Hyper Backup) for fast local recovery.',
        es: 'Agregue un disco USB externo o segundo NAS con respaldo automático (Restic, Borg o Hyper Backup) para recuperación rápida.',
      },
    })
  } else if (!input.localMediumDiffers) {
    gaps.push({
      id: 'same-media',
      rule: '2 mídias',
      title: {
        pt: 'Cópia local está no mesmo equipamento ou mídia',
        en: 'Local backup shares the same device or storage pool',
        es: 'La copia local comparte el mismo equipo o disco',
      },
      action: {
        pt: 'Evite guardar o backup apenas em outra pasta/partição do mesmo NAS ou PC. Use um disco físico separado ou unidade externa.',
        en: 'Do not keep your only backup in another folder or partition on the same NAS/PC. Use a separate physical drive or appliance.',
        es: 'No guarde su único respaldo en otra carpeta del mismo NAS o PC. Use un disco físico independiente.',
      },
    })
  }

  if (!input.hasOffsiteBackup) {
    gaps.push({
      id: 'missing-offsite',
      rule: '1 fora de casa',
      title: {
        pt: 'Nenhuma cópia fora de casa (risco de incêndio, roubo ou surto)',
        en: 'No offsite copy (fire, theft or power surge risk)',
        es: 'Sin copia externa (riesgo de incendio, robo o sobrecarga)',
      },
      action: {
        pt: 'Envie uma cópia criptografada para nuvem de objetos (Backblaze B2, Cloudflare R2, BorgBase) ou mantenha um HD sincronizado na casa de um familiar.',
        en: 'Send an encrypted copy to object storage (Backblaze B2, Cloudflare R2, BorgBase) or keep a rotated drive at a relative home.',
        es: 'Envíe una copia cifrada a almacenamiento en la nube (Backblaze B2, R2, BorgBase) o guarde un disco en casa de un familiar.',
      },
    })
  }

  if (!input.hasImmutableOrOffline) {
    gaps.push({
      id: 'missing-immutable',
      rule: '3-2-1-1',
      title: {
        pt: 'Sem proteção contra ransomware (cópia offline ou imutável)',
        en: 'No ransomware protection (offline or immutable copy)',
        es: 'Sin protección contra ransomware (copia offline o inmutable)',
      },
      action: {
        pt: 'Ative Object Lock (imutabilidade) no bucket de nuvem ou desconecte fisicamente um HD externo após o backup mensal.',
        en: 'Enable Object Lock (immutability) on your cloud bucket or keep one external drive physically unplugged between backups.',
        es: 'Active Object Lock (inmutabilidad) en la nube o desconecte físicamente un disco externo tras cada respaldo.',
      },
    })
  }

  if (!input.testedRestoreRecently) {
    gaps.push({
      id: 'untested-restore',
      rule: 'Teste (0 erros)',
      title: {
        pt: 'Restauração não testada nos últimos 90 dias',
        en: 'Restore not tested in the last 90 days',
        es: 'Restauración no probada en los últimos 90 días',
      },
      action: {
        pt: 'Backup sem teste é aposta. Restaure 2 ou 3 arquivos aleatórios e confira a chave de criptografia em um local fora do servidor principal.',
        en: 'An untested backup is a guess. Restore 2 or 3 random files and verify your encryption key is stored outside the main server.',
        es: 'Un respaldo sin prueba es una apuesta. Restaure 2 o 3 archivos al azar y verifique su clave de cifrado fuera del servidor.',
      },
    })
  }

  const status: 'at_risk' | 'partial' | 'compliant_321' | 'hardened_32110' =
    score >= 95
      ? 'hardened_32110'
      : totalCopies >= 3 && mediaTypesCount >= 2 && offsiteCount >= 1
        ? 'compliant_321'
        : totalCopies >= 2
          ? 'partial'
          : 'at_risk'

  const estimatedCloudUsdMonth = Number((sizeTb * 6).toFixed(2))

  return {
    dataSizeTb: sizeTb,
    totalCopies,
    mediaTypesCount,
    offsiteCount,
    score,
    status,
    gaps,
    estimatedCloudUsdMonth,
  }
}

// === 8. Zigbee Mesh Planner ===
export type ZigbeeWallType = 'drywall' | 'brick' | 'concrete'

export type ZigbeeMeshInput = {
  areaM2: number
  floors: number
  wallType: ZigbeeWallType
  batteryDevices: number
  routerDevices: number
  wifi24Busy: boolean
}

export function calculateZigbeeMesh(input: ZigbeeMeshInput) {
  const areaM2 = Math.min(1000, Math.max(20, Number.isFinite(input.areaM2) ? input.areaM2 : 90))
  const floors = Math.min(4, Math.max(1, Math.floor(input.floors || 1)))
  const batteryDevices = Math.min(200, Math.max(0, Math.floor(input.batteryDevices || 0)))
  const routerDevices = Math.min(100, Math.max(0, Math.floor(input.routerDevices || 0)))

  const areaPerRouter =
    input.wallType === 'concrete' ? 22 : input.wallType === 'brick' ? 32 : 45
  const byArea = Math.ceil(areaM2 / areaPerRouter)
  const byFloors = floors * 2
  const byBatteryLoad = Math.ceil(batteryDevices / 5)

  const recommendedRouters = Math.max(2, byArea, byFloors, byBatteryLoad)
  const routerDeficit = Math.max(0, recommendedRouters - routerDevices)
  const totalDevices = batteryDevices + routerDevices
  const suggestedChannel = input.wifi24Busy ? 25 : 20

  const meshHealth: 'solid' | 'borderline' | 'weak' =
    routerDeficit === 0 ? 'solid' : routerDeficit <= 2 ? 'borderline' : 'weak'

  return {
    areaM2,
    floors,
    batteryDevices,
    routerDevices,
    totalDevices,
    recommendedRouters,
    routerDeficit,
    suggestedChannel,
    meshHealth,
  }
}

// === 9. Home Maintenance Calendar Generator ===
export type PropertyType = 'apartment' | 'house'
export type HomeClimate = 'humid_coastal' | 'dry' | 'temperate'
export type MaintenanceFreq = 'monthly' | 'quarterly' | 'semiannual' | 'annual'

export type HomeMaintenanceInput = {
  propertyType: PropertyType
  hasGardenOrRoof: boolean
  hasAc: boolean
  hasWaterTank: boolean
  climate: HomeClimate
}

export type MaintenanceTask = {
  id: string
  frequency: MaintenanceFreq
  title: Record<Locale, string>
  why: Record<Locale, string>
}

export function buildHomeMaintenanceCalendar(input: HomeMaintenanceInput) {
  const tasks: MaintenanceTask[] = [
    {
      id: 'dr-breaker-test',
      frequency: 'monthly',
      title: {
        pt: 'Testar botão "T" do disjuntor DR no quadro elétrico',
        en: 'Press the "Test" button on GFCI/RCD breakers',
        es: 'Probar el botón de prueba del disyuntor diferencial',
      },
      why: {
        pt: 'Garante que a proteção contra choques elétricos desarme na hora certa.',
        en: 'Ensures shock-protection breakers trip reliably when needed.',
        es: 'Asegura que la protección contra descargas eléctricas funcione.',
      },
    },
    {
      id: 'siphons-leaks',
      frequency: 'monthly',
      title: {
        pt: 'Inspecionar sifões, engates flexíveis e registros sob pias',
        en: 'Inspect under-sink traps, supply hoses and shutoff valves',
        es: 'Revisar sifones, mangueras flexibles y llaves bajo lavabos',
      },
      why: {
        pt: 'Detecta gotejamento lento antes de estufar armários ou causar mofo.',
        en: 'Catches slow drips before cabinet swelling or hidden mold starts.',
        es: 'Detecta goteos lentos antes de dañar muebles o generar moho.',
      },
    },
    {
      id: 'silicone-grout',
      frequency: 'quarterly',
      title: {
        pt: 'Conferir silicone do box, pias e rejunte do banheiro',
        en: 'Check shower caulk, sink seals and bathroom grout',
        es: 'Revisar silicona de ducha, lavabos y fragua del baño',
      },
      why: {
        pt: 'Fissuras no rejunte são a causa mais comum de infiltração na parede vizinha.',
        en: 'Cracked caulk and grout are the top source of bathroom wall leaks.',
        es: 'Las fisuras en la junta son la causa principal de humedad en muros.',
      },
    },
    {
      id: 'windows-hinges',
      frequency: 'semiannual',
      title: {
        pt: 'Limpar trilhos de janelas/portas e lubrificar fechaduras',
        en: 'Clean window tracks and lubricate hinges and locks',
        es: 'Limpiar rieles de ventanas y lubricar bisagras y cerraduras',
      },
      why: {
        pt: 'Evita drenos entupidos em chuva forte e desgaste prematuro de roldanas.',
        en: 'Prevents rain overflow from clogged tracks and extends hardware life.',
        es: 'Evita entrada de agua de lluvia y desgaste prematuro de herrajes.',
      },
    },
    {
      id: 'gas-hose-expiry',
      frequency: 'annual',
      title: {
        pt: 'Conferir validade da mangueira e regulador de gás',
        en: 'Check gas hose and regulator expiration dates',
        es: 'Verificar fecha de vencimiento de manguera y regulador de gas',
      },
      why: {
        pt: 'Mangueiras de PVC e reguladores vencem (geralmente a cada 5 anos) e ressecam.',
        en: 'Flexible gas hoses and regulators degrade and expire over time.',
        es: 'Mangueras y reguladores caducan y se resecan con los años.',
      },
    },
  ]

  if (input.hasAc) {
    tasks.push(
      {
        id: 'ac-filter',
        frequency: 'monthly',
        title: {
          pt: 'Lavar tela/filtro do ar-condicionado',
          en: 'Wash AC intake mesh filters',
          es: 'Lavar filtros de aire acondicionado',
        },
        why: {
          pt: 'Reduz consumo elétrico e evita cheiro de mofo e perda de vazão.',
          en: 'Cuts power draw and prevents musty odors and reduced airflow.',
          es: 'Reduce consumo eléctrico y evita mal olor y pérdida de flujo.',
        },
      },
      {
        id: 'ac-deep-clean',
        frequency: 'annual',
        title: {
          pt: 'Limpeza técnica completa da evaporadora e dreno do AC',
          en: 'Schedule full AC coil and drain line cleaning',
          es: 'Limpieza técnica completa de evaporadora y drenaje del AC',
        },
        why: {
          pt: 'Previne pinga-pinga interno e protege o compressor.',
          en: 'Prevents indoor condensate leaks and protects the compressor.',
          es: 'Previene goteos internos y alarga la vida del compresor.',
        },
      },
    )
  }

  if (input.propertyType === 'house' || input.hasGardenOrRoof) {
    tasks.push(
      {
        id: 'gutters-drains',
        frequency: 'quarterly',
        title: {
          pt: 'Limpar calhas, rufos e caixas de gordura/ralos externos',
          en: 'Clear roof gutters, downspouts and outdoor drains',
          es: 'Limpiar canaletas, desagües pluviales y rejillas externas',
        },
        why: {
          pt: 'Folhas acumuladas causam retorno de água sob o telhado na primeira chuva forte.',
          en: 'Clogged gutters push rainwater under eaves during heavy storms.',
          es: 'Las hojas acumuladas provocan filtraciones bajo el techo en tormentas.',
        },
      },
      {
        id: 'roof-tiles-check',
        frequency: 'annual',
        title: {
          pt: 'Vistoria visual do telhado, cumeeira e manta impermeável',
          en: 'Inspect roof tiles, flashing and waterproofing membrane',
          es: 'Inspección visual de tejas, babetas e impermeabilización',
        },
        why: {
          pt: 'Trocar uma telha trincada custa centavos perto de refazer o forro.',
          en: 'Fixing one cracked tile early avoids costly ceiling repairs.',
          es: 'Cambiar una teja rota a tiempo evita rehacer el cielorraso.',
        },
      },
    )
  }

  if (input.hasWaterTank) {
    tasks.push({
      id: 'water-tank-clean',
      frequency: 'semiannual',
      title: {
        pt: 'Limpar e desinfetar a caixa d’água e checar a boia',
        en: 'Clean and sanitize water storage tank and inspect float valve',
        es: 'Limpiar y desinfectar el tanque de agua y revisar flotante',
      },
      why: {
        pt: 'Recomendação sanitária a cada 6 meses para manter água potável e evitar transbordamento.',
        en: 'Recommended every 6 months for safe water quality and leak prevention.',
        es: 'Recomendado cada 6 meses para calidad sanitaria y evitar desbordes.',
      },
    })
  }

  if (input.climate === 'humid_coastal') {
    tasks.push({
      id: 'anti-mold-salt',
      frequency: 'quarterly',
      title: {
        pt: 'Checar sinais de maresia/ferrugem em ferragens e mofo em armários',
        en: 'Check hinges/hardware for salt corrosion and closets for mold',
        es: 'Revisar corrosión por humedad en herrajes y moho en armarios',
      },
      why: {
        pt: 'Ambientes úmidos ou litorâneos aceleram oxidação e fungos atrás de móveis.',
        en: 'Humid and coastal air accelerates rust and hidden mildew behind furniture.',
        es: 'La humedad alta acelera el óxido y los hongos detrás de muebles.',
      },
    })
  }

  const order: Record<MaintenanceFreq, number> = {
    monthly: 1,
    quarterly: 2,
    semiannual: 3,
    annual: 4,
  }
  tasks.sort((a, b) => order[a.frequency] - order[b.frequency])

  return {
    tasks,
    counts: {
      monthly: tasks.filter((t) => t.frequency === 'monthly').length,
      quarterly: tasks.filter((t) => t.frequency === 'quarterly').length,
      semiannual: tasks.filter((t) => t.frequency === 'semiannual').length,
      annual: tasks.filter((t) => t.frequency === 'annual').length,
    },
  }
}

// === 10. Scam Simulator Quiz ===
export type ScamScenario = {
  id: string
  channel: 'WhatsApp' | 'SMS' | 'E-mail' | 'Ligação'
  sender: Record<Locale, string>
  message: Record<Locale, string>
  isScam: boolean
  redFlags: Record<Locale, string[]>
  explanation: Record<Locale, string>
}

export const SCAM_SCENARIOS: ScamScenario[] = [
  {
    id: 'fake-bank-card',
    channel: 'Ligação',
    sender: { pt: 'Central de Segurança (0800 mascarado)', en: 'Bank Fraud Dept (spoofed caller ID)', es: 'Seguridad Bancaria (número falsificado)' },
    message: {
      pt: '"Detectamos uma compra de R$ 2.890 no seu cartão. Para cancelar agora, digite sua senha no teclado e corte o cartão ao meio deixando o chip intacto que nosso motoboy vai recolher."',
      en: '"We detected a $2,890 charge on your card. Read back the 6-digit code we just texted you and hand your cut card to our courier for replacement."',
      es: '"Detectamos un cargo de $2.890. Díganos el código SMS que acaba de recibir y entregue la tarjeta cortada a nuestro mensajero."',
    },
    isScam: true,
    redFlags: {
      pt: ['Nenhum banco envia motoboy para recolher cartão.', 'Banco nunca pede senha por telefone nem código SMS.'],
      en: ['Banks never send couriers to pick up your card.', 'Never share 6-digit SMS codes or PINs over the phone.'],
      es: ['Ningún banco envía mensajeros a recoger tarjetas.', 'Nunca comparta códigos SMS ni contraseñas por teléfono.'],
    },
    explanation: {
      pt: 'Golpe clássico do falso motoboy. Desligue na hora e abra o aplicativo oficial do banco por conta própria.',
      en: 'Classic fake-courier / bank impersonation scam. Hang up and open your official banking app directly.',
      es: 'Estafa clásica de falso funcionario bancario. Cuelgue y abra la app oficial de su banco.',
    },
  },
  {
    id: 'customs-sms-fee',
    channel: 'SMS',
    sender: { pt: 'Entrega-BR (link encurtado)', en: 'Parcel-Alert (shortened link)', es: 'Envios-Info (enlace corto)' },
    message: {
      pt: '"Seu pacote foi retido na alfândega. Pague a taxa de R$ 27,90 via Pix em até 2 horas no link encomenda-libera.top ou o objeto será devolvido."',
      en: '"Your package is held at customs. Pay the $4.90 release fee within 2 hours at parcel-release-now.top or it will be returned."',
      es: '"Su paquete quedó retenido en aduana. Pague $4,90 en 2 horas en envio-libera.top o será devuelto."',
    },
    isScam: true,
    redFlags: {
      pt: ['Domínio estranho (.top) fora do site oficial dos Correios.', 'Urgência artificial de 2 horas para pagamento via Pix.'],
      en: ['Unofficial .top domain instead of the carrier site.', 'Artificial 2-hour deadline to rush payment.'],
      es: ['Dominio .top no oficial fuera del correo postal.', 'Urgencia artificial de 2 horas para apresurar el pago.'],
    },
    explanation: {
      pt: 'Golpe da taxa falsa de encomenda. Sempre confira rastreio digitando manualmente o código no site oficial da transportadora.',
      en: 'Smishing parcel fee scam. Always track deliveries by typing the tracking number directly on the carrier official website.',
      es: 'Estafa de tasa aduanera falsa. Consulte siempre el seguimiento directamente en la web oficial del correo.',
    },
  },
  {
    id: 'legit-app-alert',
    channel: 'E-mail',
    sender: { pt: 'no-reply@accounts.google.com', en: 'no-reply@accounts.google.com', es: 'no-reply@accounts.google.com' },
    message: {
      pt: '"Novo login detectado em um dispositivo Windows em São Paulo. Se foi você, nenhuma ação é necessária. Caso contrário, abra as configurações da sua conta Google diretamente no navegador."',
      en: '"New sign-in detected on a Windows device. If this was you, no action is needed. Otherwise, visit your Google Account security settings directly."',
      es: '"Nuevo inicio de sesión detectado en un dispositivo Windows. Si fue usted, no necesita hacer nada. De lo contrario, revise la seguridad directamente en su cuenta Google."',
    },
    isScam: false,
    redFlags: {
      pt: ['Remetente oficial exato, sem urgência financeira nem pedido de senha.', 'Orienta a verificar diretamente nas configurações da conta.'],
      en: ['Exact official sender domain, no payment demand or password request.', 'Directs you to check settings on your own account.'],
      es: ['Remitente oficial exacto, sin pedir dinero ni contraseñas.', 'Indica revisar directamente la configuración de su cuenta.'],
    },
    explanation: {
      pt: 'Aviso legítimo de segurança. Mesmo assim, o hábito mais seguro é abrir o site/app manualmente em vez de clicar em links no e-mail.',
      en: 'Legitimate security notification. Even so, the safest habit is opening your account page manually rather than clicking email links.',
      es: 'Notificación legítima de seguridad. Aun así, el mejor hábito es abrir la página de su cuenta manualmente.',
    },
  },
  {
    id: 'whatsapp-family-new-number',
    channel: 'WhatsApp',
    sender: { pt: 'Número desconhecido com foto de familiar', en: 'Unknown number with family photo', es: 'Número desconocido con foto familiar' },
    message: {
      pt: '"Oi, troquei de número porque meu celular quebrou! Salva esse novo. Consegue fazer um Pix de R$ 950 agora para pagar um boleto que vence hoje? Amanhã cedo te devolvo!"',
      en: '"Hi, my phone broke so this is my new number! Can you wire $350 right now for an urgent bill? I will pay you back tomorrow morning!"',
      es: '"Hola, cambié de número porque se rompió mi teléfono. ¿Puedes transferirme $350 ahora para un pago urgente? Mañana te lo devuelvo."',
    },
    isScam: true,
    redFlags: {
      pt: ['Foto pública copiada + história de número novo com pedido urgente de dinheiro.', 'Conta de destino costuma estar no nome de um terceiro desconhecido.'],
      en: ['Copied profile photo + new number story asking for urgent money.', 'Recipient bank account is usually under a stranger name.'],
      es: ['Foto copiada + excusa de número nuevo pidiendo dinero urgente.', 'La cuenta destino suele estar a nombre de un desconocido.'],
    },
    explanation: {
      pt: 'Golpe do novo número no WhatsApp. Nunca transfira sem ligar por voz/vídeo para o número antigo ou confirmar pessoalmente.',
      en: 'Classic "Hi Mom / new number" WhatsApp scam. Always call the person on their old number or confirm by voice/video first.',
      es: 'Estafa clásica de suplantación por WhatsApp. Llame siempre por voz o video antes de transferir dinero.',
    },
  },
  {
    id: 'whatsapp-sms-code-ad',
    channel: 'WhatsApp',
    sender: { pt: 'Comprador interessado em anúncio OLX/Marketplace', en: 'Buyer from online marketplace ad', es: 'Comprador de anuncio online' },
    message: {
      pt: '"Quero fechar a compra hoje! A plataforma pediu para confirmar seu anúncio: me passa o código de 6 dígitos que acabou de chegar no seu SMS para liberar o pagamento."',
      en: '"I want to buy your item today! To verify you are real, send me the 6-digit Google/WhatsApp code that just arrived by text."',
      es: '"Quiero comprarlo hoy. Para verificar el anuncio, pásame el código de 6 dígitos que acaba de llegarte por SMS."',
    },
    isScam: true,
    redFlags: {
      pt: ['O código SMS é a chave para registrar seu WhatsApp no celular do golpista.', 'Nenhuma plataforma pede código de 6 dígitos via chat com comprador.'],
      en: ['That 6-digit code hijacks your WhatsApp or phone verification.', 'No marketplace asks you to read SMS codes to a buyer.'],
      es: ['Ese código SMS sirve para clonar su WhatsApp en otro teléfono.', 'Ninguna plataforma pide reenviar códigos SMS a un comprador.'],
    },
    explanation: {
      pt: 'Golpe da clonagem de WhatsApp. Jamais compartilhe códigos de 6 dígitos recebidos por SMS e ative a confirmação em duas etapas no app.',
      en: 'Account takeover scam. Never share 6-digit SMS verification codes and enable two-step verification PIN in WhatsApp.',
      es: 'Intento de robo de cuenta. Nunca comparta códigos SMS de 6 dígitos y active la verificación en dos pasos.',
    },
  },
  {
    id: 'legit-billing-portal',
    channel: 'E-mail',
    sender: { pt: 'fatura@provedor-oficial.com.br', en: 'billing@official-isp.com', es: 'facturacion@proveedor-oficial.com' },
    message: {
      pt: '"Sua fatura mensal de internet já está disponível na Área do Cliente do aplicativo oficial. Vencimento dia 15. Não enviamos links de Pix fora do app."',
      en: '"Your monthly internet statement is now ready inside your official customer portal app. Due on the 15th. We never request wire transfers outside the portal."',
      es: '"Su factura mensual ya está disponible dentro de la app oficial de clientes. Vencimiento día 15. No solicitamos transferencias fuera del portal."',
    },
    isScam: false,
    redFlags: {
      pt: ['Não pressiona por pagamento imediato nem envia link suspeito.', 'Direciona o cliente a pagar apenas dentro do aplicativo oficial.'],
      en: ['No artificial urgency or shady payment link.', 'Instructs you to pay inside the official customer app.'],
      es: ['Sin urgencia falsa ni enlaces sospechosos.', 'Indica pagar únicamente dentro de la app oficial.'],
    },
    explanation: {
      pt: 'Comunicação legítima e segura. Abrir o aplicativo oficial por conta própria confirma o valor e o código de barras sem risco.',
      en: 'Legitimate billing notice. Opening the official app directly confirms the amount and due date safely.',
      es: 'Aviso legítimo de facturación. Abrir la app oficial directamente confirma el importe con seguridad.',
    },
  },
]

export function scoreScamQuiz(answers: Record<string, boolean>) {
  const total = SCAM_SCENARIOS.length
  let answered = 0
  let correct = 0
  for (const s of SCAM_SCENARIOS) {
    if (typeof answers[s.id] === 'boolean') {
      answered++
      if (answers[s.id] === s.isScam) correct++
    }
  }
  const pct = total ? Math.round((correct / total) * 100) : 0
  const level: 'expert' | 'good' | 'caution' =
    pct >= 83 ? 'expert' : pct >= 50 ? 'good' : 'caution'
  return { answered, correct, total, pct, level }
}

// === 11. Genealogy Surname Variants Generator ===
export function generateSurnameVariants(rawSurname: string) {
  const cleaned = rawSurname.trim().replace(/\s+/g, ' ')
  if (!cleaned) {
    return { base: '', variants: [] as string[] }
  }
  const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const cap = (s: string) =>
    s
      .split(' ')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
      .join(' ')

  const pool = new Set<string>()
  const add = (candidate: string) => {
    const c = cap(candidate.trim())
    if (c && c.length >= 2) pool.add(c)
  }

  const base = cap(cleaned)
  const ascii = cap(stripAccents(cleaned))
  add(base)
  add(ascii)

  // German umlauts
  if (/[äöüÄÖÜ]/.test(cleaned)) {
    add(cleaned.replace(/ä/gi, 'ae').replace(/ö/gi, 'oe').replace(/ü/gi, 'ue'))
  }

  const rules: Array<[RegExp, string]> = [
    [/([bcdfghjklmnpqrstvwxyz])\1/gi, '$1'], // collapse double consonants (Schmitt -> Schmit, Giannini -> Gianini)
    [/sch/gi, 'ch'],
    [/sch/gi, 'sh'],
    [/ph/gi, 'f'],
    [/th/gi, 't'],
    [/ck/gi, 'k'],
    [/ck/gi, 'c'],
    [/z$/i, 's'], // Rodriguez -> Rodrigues
    [/s$/i, 'z'], // Rodrigues -> Rodriguez
    [/ou/gi, 'o'], // Souza -> Soza
    [/z/gi, 's'], // Souza -> Sousa
    [/s(?=[aeiou])/gi, 'z'], // Sousa -> Souza
    [/y/gi, 'i'],
    [/i(?=[aeiou]|$)/gi, 'y'],
    [/w/gi, 'v'],
    [/v/gi, 'w'],
    [/ll/gi, 'l'],
    [/lh/gi, 'li'],
    [/nh/gi, 'ni'],
    [/gn/gi, 'nh'],
    [/zz/gi, 'z'],
    [/ss/gi, 'c'],
    [/ç/gi, 'ss'],
    [/ç/gi, 'c'],
    [/k/gi, 'c'],
    [/qu(?=[ei])/gi, 'k'],
    [/gi(?=[aeiou])/gi, 'j'],
    [/ch(?=[aeiou])/gi, 'x'],
    [/x/gi, 'ch'],
  ]

  const seeds = Array.from(pool)
  for (const seed of seeds) {
    for (const [rx, rep] of rules) {
      if (rx.test(seed)) {
        add(seed.replace(rx, rep))
      }
    }
  }

  // Also expand single common consonants for Italian/German records (t -> tt, n -> nn, l -> ll, s -> ss)
  const asciiLower = ascii.toLowerCase()
  for (const ch of ['t', 'n', 'l', 's', 'z', 'm', 'p', 'r']) {
    const idx = asciiLower.indexOf(ch, 1)
    if (idx > 0 && idx < asciiLower.length - 1 && asciiLower[idx + 1] !== ch && asciiLower[idx - 1] !== ch) {
      add(asciiLower.slice(0, idx) + ch + ch + asciiLower.slice(idx + 1))
    }
  }

  const variants = Array.from(pool).filter((v) => v.toLowerCase() !== base.toLowerCase())
  return { base, variants: variants.slice(0, 18) }
}

// === 12. Stingless Bee Meliponary Calendar ===
export type BeeRegion = 'sul' | 'sudeste_centro' | 'nordeste' | 'norte'

export type BeeSeasonBlock = {
  id: 'primavera' | 'verao' | 'outono' | 'inverno'
  months: Record<Locale, string>
  focus: Record<Locale, string>
  tasks: Record<Locale, string[]>
}

export function buildBeeCalendar(speciesId: BeeSpeciesId, region: BeeRegion) {
  const spec = BEE_SPECIES_LIST.find((s) => s.id === speciesId) ?? BEE_SPECIES_LIST[0]
  const isColdWinter = region === 'sul' || region === 'sudeste_centro'
  const isMelipona = ['mandacaia', 'jandaira', 'urucu-nordestina', 'urucu-amarela'].includes(spec.id)

  const seasons: BeeSeasonBlock[] = [
    {
      id: 'primavera',
      months: { pt: 'Setembro a Novembro', en: 'September to November', es: 'Septiembre a Noviembre' },
      focus: {
        pt: 'Pico de florada e divisões',
        en: 'Peak bloom & colony splits',
        es: 'Pico de floración y divisiones',
      },
      tasks: {
        pt: [
          'Melhor janela do ano para multiplicar colônias fortes (verifique discos de cria maduros e reserva de pólen).',
          'Instale melgueiras limpas quando o ninho e sobreninho estiverem lotados.',
          'Suspenda alimentação artificial assim que notar entrada intensa de pólen natural.',
        ],
        en: [
          'Best window of the year to split strong colonies (check mature brood combs and pollen stores).',
          'Add clean honey supers once brood modules are full.',
          'Stop artificial syrup feeding as soon as natural pollen flow picks up.',
        ],
        es: [
          'Mejor ventana anual para dividir colonias fuertes con cría madura y reservas.',
          'Agregue alzas melarias limpias cuando el nido esté completo.',
          'Suspenda el jarabe artificial al notar entrada fuerte de polen natural.',
        ],
      },
    },
    {
      id: 'verao',
      months: { pt: 'Dezembro a Fevereiro', en: 'December to February', es: 'Diciembre a Febrero' },
      focus: {
        pt: 'Colheita responsável e proteção contra calor/chuvas',
        en: 'Responsible harvest & heat/rain protection',
        es: 'Cosecha responsable y protección contra calor/lluvias',
      },
      tasks: {
        pt: [
          isMelipona
            ? 'Janelas de colheita de mel em melgueiras cheias (colha apenas potes operculados e mantenha reserva).'
            : 'Avalie colheita moderada somente em colônias maduras com mais de 1 ano na caixa.',
          'Verifique sombra nos horários de sol forte (11h às 15h) e telhado contra chuvas pesadas.',
          'Reforce barreira contra formigas nos suportes após dias chuvosos.',
        ],
        en: [
          isMelipona
            ? 'Harvest window for full honey supers (only sealed pots, always leaving reserves).'
            : 'Consider modest harvest only on mature colonies established for over 1 year.',
          'Check afternoon shade (11am to 3pm) and rain roofs over hive lids.',
          'Refresh ant barriers on hive stands after heavy rain.',
        ],
        es: [
          isMelipona
            ? 'Ventana de cosecha en alzas llenas (solo potes operculados, dejando reserva).'
            : 'Evalúe cosecha moderada solo en colonias maduras con más de 1 año.',
          'Verifique sombra al mediodía y techos impermeables ante lluvias intensas.',
          'Renueve barreras contra hormigas tras días de lluvia.',
        ],
      },
    },
    {
      id: 'outono',
      months: { pt: 'Março a Maio', en: 'March to May', es: 'Marzo a Mayo' },
      focus: {
        pt: 'Preparação de reservas e vedação',
        en: 'Reserve building & sealing',
        es: 'Preparación de reservas y sellado',
      },
      tasks: {
        pt: [
          'Encerre divisões tardias para que as colônias novas ganhem força antes do frio ou estiagem.',
          'Revise frestas da caixa com fita crepe ou cera mista para evitar entrada de forídeos.',
          'Faça revisão rápida de estoque de mel e pólen nas caixas mais jovens.',
        ],
        en: [
          'Stop late splits so young colonies build strength before cold or dry weather.',
          'Seal box gaps with tape or beeswax to keep phorid flies out.',
          'Check honey and pollen reserves in newer colonies.',
        ],
        es: [
          'Detenga divisiones tardías para que las colonias nuevas ganen fuerza.',
          'Selle rendijas con cinta o cera para bloquear moscas fóridas.',
          'Revise reservas de miel y polen en colmenas jóvenes.',
        ],
      },
    },
    {
      id: 'inverno',
      months: { pt: 'Junho a Agosto', en: 'June to August', es: 'Junio a Agosto' },
      focus: isColdWinter
        ? {
            pt: 'Proteção térmica e mínima intervenção',
            en: 'Thermal protection & minimal disturbance',
            es: 'Protección térmica y mínima intervención',
          }
        : {
            pt: 'Acompanhamento de estiagem / florada seca',
            en: 'Dry-season monitoring & support',
            es: 'Seguimiento de estación seca',
          },
      tasks: isColdWinter
        ? {
            pt: [
              'Evite abrir as caixas em dias frios (< 20 °C) para não resfriar os discos de cria.',
              'Proteja contra vento sul direto e use cobertura térmica se necessário.',
              'Ofereça xarope 1:1 (em pequenas doses internas) apenas para colônias fracas ou sem estoque.',
            ],
            en: [
              'Avoid opening hives on cold days (< 20 °C) so brood combs do not chill.',
              'Shield hives from direct cold wind and add insulation if needed.',
              'Offer small internal 1:1 syrup doses only to weak colonies low on stores.',
            ],
            es: [
              'Evite abrir cajas en días fríos (< 20 °C) para no enfriar la cría.',
              'Proteja del viento frío directo y agregue aislamiento si hace falta.',
              'Ofrezca jarabe 1:1 en dosis pequeñas solo a colonias débiles.',
            ],
          }
        : {
            pt: [
              'No Nordeste/Norte, acompanhe o regime de chuvas local e ofereça água limpa próxima ao meliponário.',
              'Monitore colônias jovens na seca severa com pequenas doses de xarope 1:1 no fim da tarde.',
              'Mantenha inspeções rápidas e higiênicas contra forídeos e traças.',
            ],
            en: [
              'Monitor local dry/rainy shifts and keep a clean shallow water source nearby.',
              'Support young colonies during severe dry spells with small late-afternoon 1:1 syrup doses.',
              'Keep quick sanitary checks against phorid flies and wax moths.',
            ],
            es: [
              'Acompañe el ciclo seco/lluvioso local y mantenga agua limpia con piedras cerca.',
              'Apoye colonias jóvenes en sequía severa con dosis pequeñas de jarabe 1:1 al atardecer.',
              'Realice controles sanitarios breves contra fóridos.',
            ],
          },
    },
  ]

  return {
    spec,
    region,
    seasons,
    bestDivisionWindow: {
      pt: isColdWinter ? 'Setembro a Fevereiro' : 'Início da estação chuvosa / florada',
      en: isColdWinter ? 'September to February' : 'Start of rainy / bloom season',
      es: isColdWinter ? 'Septiembre a Febrero' : 'Inicio de temporada de lluvias / floración',
    },
    avoidOpeningWindow: {
      pt: isColdWinter ? 'Junho a Agosto (dias < 20 °C)' : 'Dias de chuva forte ou calor extremo',
      en: isColdWinter ? 'June to August (days < 20 °C)' : 'Heavy rain or extreme heat',
      es: isColdWinter ? 'Junio a Agosto (días < 20 °C)' : 'Lluvias fuertes o calor extremo',
    },
  }
}

// === 13. AC BTU Calculator ===
export type SunExposure = 'low' | 'morning' | 'afternoon'

export type AcBtuInput = {
  areaM2: number
  sunExposure: SunExposure
  people: number
  electronics: number
}

const AC_COMMERCIAL_TIERS = [9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000]

export function calculateAcBtu(input: AcBtuInput) {
  const areaM2 = Math.min(300, Math.max(4, Number.isFinite(input.areaM2) ? input.areaM2 : 15))
  const people = Math.min(40, Math.max(1, Math.floor(input.people || 1)))
  const electronics = Math.min(30, Math.max(0, Math.floor(input.electronics || 0)))
  const btuPerM2 = input.sunExposure === 'afternoon' ? 800 : 600
  const btuPerExtra = input.sunExposure === 'afternoon' ? 800 : 600

  const baseBtu = Math.round(areaM2 * btuPerM2)
  const peopleBtu = Math.max(0, people - 1) * btuPerExtra
  const electronicsBtu = electronics * 600
  const totalBtu = baseBtu + peopleBtu + electronicsBtu

  const recommendedBtu =
    AC_COMMERCIAL_TIERS.find((tier) => tier >= totalBtu) ??
    Math.ceil(totalBtu / 6000) * 6000

  // Typical Inverter COP ~3.2
  const estimatedDrawWatts = Math.round(recommendedBtu / 3.412 / 3.2)

  return {
    areaM2,
    btuPerM2,
    baseBtu,
    peopleBtu,
    electronicsBtu,
    totalBtu,
    recommendedBtu,
    estimatedDrawWatts,
  }
}

// === 14. Local Passphrase Entropy & Strength ===
export type PassphraseEntropyInput = {
  wordCount: number
  poolSize: number
  includeNumber: boolean
  capitalize: boolean
}

export function calculatePassphraseEntropy(input: PassphraseEntropyInput) {
  const words = Math.min(10, Math.max(3, Math.floor(input.wordCount || 5)))
  const pool = Math.max(64, Math.floor(input.poolSize || 128))
  const bitsPerWord = Math.log2(pool)
  const extraBits = (input.includeNumber ? Math.log2(90) : 0) + (input.capitalize ? words * 0.5 : 0)
  const entropyBits = Math.round(words * bitsPerWord + extraBits)
  const strength: 'fair' | 'strong' | 'very_strong' =
    entropyBits >= 55 ? 'very_strong' : entropyBits >= 38 ? 'strong' : 'fair'

  return { words, entropyBits, strength }
}

// === 15. UPS Sizing & Runtime Calculator ===
export type UpsSizingInput = {
  loadWatts: number
  powerFactor: number
  targetMinutes: number
  headroomPct: number
}

const UPS_VA_TIERS = [600, 800, 1000, 1200, 1500, 2000, 2200, 3000]

export function calculateUpsSizing(input: UpsSizingInput) {
  const loadWatts = Math.min(3000, Math.max(10, Number.isFinite(input.loadWatts) ? input.loadWatts : 65))
  const powerFactor = Math.min(0.95, Math.max(0.5, Number.isFinite(input.powerFactor) ? input.powerFactor : 0.6))
  const targetMinutes = Math.min(180, Math.max(5, Math.floor(input.targetMinutes || 20)))
  const headroomPct = Math.min(50, Math.max(10, Number.isFinite(input.headroomPct) ? input.headroomPct : 25))

  const requiredWattsWithHeadroom = Math.ceil(loadWatts * (1 + headroomPct / 100))
  const minimumVa = Math.ceil(requiredWattsWithHeadroom / powerFactor)
  const recommendedVa =
    UPS_VA_TIERS.find((tier) => tier >= minimumVa) ?? Math.ceil(minimumVa / 500) * 500

  // Account for ~85% inverter efficiency and ~70% usable depth-of-discharge on 12V lead-acid
  const energyNeededWh = (loadWatts * (targetMinutes / 60)) / 0.85
  const recommendedBatteryAh12V = Math.ceil(energyNeededWh / 12 / 0.7)
  const batteries7AhCount = Math.max(1, Math.ceil(recommendedBatteryAh12V / 7))

  return {
    loadWatts,
    powerFactor,
    targetMinutes,
    requiredWattsWithHeadroom,
    minimumVa,
    recommendedVa,
    energyNeededWh: Number(energyNeededWh.toFixed(1)),
    recommendedBatteryAh12V,
    batteries7AhCount,
  }
}

// === 16. Hourly Rate Calculator (CLT vs PJ / Freelance) ===
export type HourlyRateInput = {
  monthlyGross: number
  monthlyBenefits: number
  hoursPerWeek: number
  commuteHoursPerWeek: number
  includeThirteenthAndVacation: boolean
  freelanceTaxPct: number
  freelanceFixedCosts: number
  nonBillablePct: number
  vacationWeeksPerYear: number
}

export function calculateHourlyRate(input: HourlyRateInput) {
  const gross = Math.max(100, Number.isFinite(input.monthlyGross) ? input.monthlyGross : 5000)
  const benefits = Math.max(0, Number.isFinite(input.monthlyBenefits) ? input.monthlyBenefits : 800)
  const hoursWeek = Math.min(80, Math.max(5, Number.isFinite(input.hoursPerWeek) ? input.hoursPerWeek : 40))
  const commuteWeek = Math.min(30, Math.max(0, Number.isFinite(input.commuteHoursPerWeek) ? input.commuteHoursPerWeek : 5))
  const taxPct = Math.min(50, Math.max(0, Number.isFinite(input.freelanceTaxPct) ? input.freelanceTaxPct : 10))
  const fixedCosts = Math.max(0, Number.isFinite(input.freelanceFixedCosts) ? input.freelanceFixedCosts : 400)
  const nonBillablePct = Math.min(60, Math.max(0, Number.isFinite(input.nonBillablePct) ? input.nonBillablePct : 20))
  const vacWeeks = Math.min(12, Math.max(0, Number.isFinite(input.vacationWeeksPerYear) ? input.vacationWeeksPerYear : 4))

  const workingWeeks = Math.max(1, 52 - vacWeeks)
  const annualWorkHours = hoursWeek * workingWeeks
  const annualTotalHoursWithCommute = (hoursWeek + commuteWeek) * workingWeeks

  // CLT total annual package: 12 salaries + optional (13th + 1/3 vacation + 8% FGTS on 13.33 salaries) + 12x benefits
  const cltMultiplier = input.includeThirteenthAndVacation ? 13.3333 + 13.3333 * 0.08 : 12
  const annualCltPackage = gross * cltMultiplier + benefits * 12
  const monthlyCltEquivalent = annualCltPackage / 12

  const cltHourlyNominal = gross / ((hoursWeek * 52) / 12)
  const cltHourlyRealPackage = annualCltPackage / annualWorkHours
  const cltHourlyWithCommute = annualCltPackage / annualTotalHoursWithCommute

  // Freelance / PJ needed to match the full CLT annual package + fixed costs + taxes + non-billable time
  const targetAnnualBeforeTax = (annualCltPackage + fixedCosts * 12) / Math.max(0.1, 1 - taxPct / 100)
  const pjMonthlyRevenueNeeded = targetAnnualBeforeTax / 12
  const billableHoursYear = annualWorkHours * (1 - nonBillablePct / 100)
  const freelanceHourlyMinimum = targetAnnualBeforeTax / Math.max(1, billableHoursYear)
  const freelanceDailyRate = freelanceHourlyMinimum * (hoursWeek / 5)

  return {
    annualCltPackage,
    monthlyCltEquivalent,
    cltHourlyNominal,
    cltHourlyRealPackage,
    cltHourlyWithCommute,
    pjMonthlyRevenueNeeded,
    freelanceHourlyMinimum,
    freelanceDailyRate,
    billableHoursMonth: Math.round(billableHoursYear / 12),
  }
}

// === 17. Compound Interest Calculator ===
export type CompoundInterestInput = {
  initialAmount: number
  monthlyContribution: number
  annualRatePct: number
  years: number
}

export type CompoundYearRow = {
  year: number
  totalInvested: number
  totalInterest: number
  balance: number
}

export function calculateCompoundInterest(input: CompoundInterestInput) {
  const initial = Math.max(0, Number.isFinite(input.initialAmount) ? input.initialAmount : 5000)
  const monthly = Math.max(0, Number.isFinite(input.monthlyContribution) ? input.monthlyContribution : 500)
  const annualRate = Math.min(100, Math.max(0, Number.isFinite(input.annualRatePct) ? input.annualRatePct : 10))
  const years = Math.min(50, Math.max(1, Math.floor(input.years || 10)))

  // Equivalent effective monthly rate: (1 + r)^(1/12) - 1
  const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1
  let balance = initial
  let invested = initial
  const rows: CompoundYearRow[] = []

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      balance = balance * (1 + monthlyRate) + monthly
      invested += monthly
    }
    rows.push({
      year: y,
      totalInvested: Number(invested.toFixed(2)),
      totalInterest: Number((balance - invested).toFixed(2)),
      balance: Number(balance.toFixed(2)),
    })
  }

  const finalBalance = rows[rows.length - 1]?.balance ?? initial
  const totalInvested = rows[rows.length - 1]?.totalInvested ?? initial
  const totalInterest = Number((finalBalance - totalInvested).toFixed(2))
  const interestSharePct = finalBalance > 0 ? Number(((totalInterest / finalBalance) * 100).toFixed(1)) : 0

  return {
    finalBalance,
    totalInvested,
    totalInterest,
    interestSharePct,
    monthlyRatePct: Number((monthlyRate * 100).toFixed(3)),
    rows,
  }
}

// === 18. Fuel (Ethanol vs Gas) & Trip Cost Calculator ===
export type FuelTripInput = {
  ethanolPrice: number
  gasPrice: number
  ethanolKmPerL: number
  gasKmPerL: number
  distanceKm: number
  tolls: number
  passengers: number
}

export function calculateFuelAndTrip(input: FuelTripInput) {
  const ethPrice = Math.max(0.1, Number.isFinite(input.ethanolPrice) ? input.ethanolPrice : 4.1)
  const gasPrice = Math.max(0.1, Number.isFinite(input.gasPrice) ? input.gasPrice : 6.1)
  const ethKmL = Math.max(1, Number.isFinite(input.ethanolKmPerL) ? input.ethanolKmPerL : 8.5)
  const gasKmL = Math.max(1, Number.isFinite(input.gasKmPerL) ? input.gasKmPerL : 12.0)
  const dist = Math.max(1, Number.isFinite(input.distanceKm) ? input.distanceKm : 300)
  const tolls = Math.max(0, Number.isFinite(input.tolls) ? input.tolls : 0)
  const passengers = Math.min(20, Math.max(1, Math.floor(input.passengers || 1)))

  const priceRatioPct = Number(((ethPrice / gasPrice) * 100).toFixed(1))
  const efficiencyRatioPct = Number(((ethKmL / gasKmL) * 100).toFixed(1))
  const costPerKmEth = ethPrice / ethKmL
  const costPerKmGas = gasPrice / gasKmL
  const winner: 'ethanol' | 'gasoline' = costPerKmEth < costPerKmGas ? 'ethanol' : 'gasoline'

  const litersEth = dist / ethKmL
  const litersGas = dist / gasKmL
  const tripFuelEth = litersEth * ethPrice
  const tripFuelGas = litersGas * gasPrice
  const bestFuelCost = Math.min(tripFuelEth, tripFuelGas)
  const totalTripCost = bestFuelCost + tolls
  const costPerPassenger = totalTripCost / passengers
  const savingsOnTrip = Math.abs(tripFuelEth - tripFuelGas)

  return {
    priceRatioPct,
    efficiencyRatioPct,
    costPerKmEth,
    costPerKmGas,
    winner,
    litersEth,
    litersGas,
    tripFuelEth,
    tripFuelGas,
    totalTripCost,
    costPerPassenger,
    savingsOnTrip,
  }
}

// === 19. Loan & Mortgage Calculator (SAC vs Price + Extra Amortization) ===
export type LoanInput = {
  principal: number
  annualRatePct: number
  months: number
  extraMonthlyAmortization: number
}

export function calculateLoanSacPrice(input: LoanInput) {
  const P = Math.max(1000, Number.isFinite(input.principal) ? input.principal : 300000)
  const annualRate = Math.min(60, Math.max(0.1, Number.isFinite(input.annualRatePct) ? input.annualRatePct : 10.5))
  const n = Math.min(480, Math.max(6, Math.floor(input.months || 240)))
  const extra = Math.max(0, Number.isFinite(input.extraMonthlyAmortization) ? input.extraMonthlyAmortization : 0)

  const i = Math.pow(1 + annualRate / 100, 1 / 12) - 1

  // Price (constant payment)
  const pricePayment = (P * (i * Math.pow(1 + i, n))) / (Math.pow(1 + i, n) - 1)
  const priceTotalPaid = pricePayment * n
  const priceTotalInterest = priceTotalPaid - P

  // SAC (constant amortization)
  const sacAmort = P / n
  const sacFirstPayment = sacAmort + P * i
  const sacLastPayment = sacAmort + sacAmort * i
  let sacBal = P
  let sacTotalPaid = 0
  for (let m = 1; m <= n; m++) {
    const interest = sacBal * i
    sacTotalPaid += sacAmort + interest
    sacBal -= sacAmort
  }
  const sacTotalInterest = sacTotalPaid - P

  // SAC with extra monthly amortization
  let extraBal = P
  let extraMonths = 0
  let extraTotalPaid = 0
  while (extraBal > 0.01 && extraMonths < n) {
    extraMonths++
    const interest = extraBal * i
    const amortThisMonth = Math.min(extraBal, sacAmort + extra)
    extraTotalPaid += amortThisMonth + interest
    extraBal -= amortThisMonth
  }
  const extraTotalInterest = extraTotalPaid - P
  const monthsSaved = Math.max(0, n - extraMonths)
  const interestSaved = Math.max(0, sacTotalInterest - extraTotalInterest)

  return {
    monthlyRatePct: Number((i * 100).toFixed(3)),
    pricePayment,
    priceTotalPaid,
    priceTotalInterest,
    sacFirstPayment,
    sacLastPayment,
    sacTotalPaid,
    sacTotalInterest,
    sacVsPriceSavings: Math.max(0, priceTotalInterest - sacTotalInterest),
    extraMonths,
    monthsSaved,
    interestSaved,
  }
}

// === 20. Percentage, Discount & Rule of Three ===
export function calculatePercentages(params: {
  pctOfValPct: number
  pctOfValBase: number
  partVal: number
  wholeVal: number
  basePrice: number
  discountPct: number
  ruleA: number
  ruleB: number
  ruleC: number
}) {
  const pctOfResult = (params.pctOfValPct / 100) * params.pctOfValBase
  const whatPctResult = params.wholeVal !== 0 ? (params.partVal / params.wholeVal) * 100 : 0
  const discountAmount = (params.discountPct / 100) * params.basePrice
  const priceAfterDiscount = params.basePrice - discountAmount
  const priceAfterIncrease = params.basePrice + discountAmount
  const ruleOfThreeX = params.ruleA !== 0 ? (params.ruleB * params.ruleC) / params.ruleA : 0

  return {
    pctOfResult,
    whatPctResult,
    discountAmount,
    priceAfterDiscount,
    priceAfterIncrease,
    ruleOfThreeX,
  }
}

// === 21. BBQ & Party Calculator ===
export type BbqInput = {
  adults: number
  children: number
  durationHours: number
  beerDrinkers: number
  meatPricePerKg: number
}

export function calculateBbqParty(input: BbqInput) {
  const adults = Math.min(300, Math.max(1, Math.floor(input.adults || 10)))
  const children = Math.min(200, Math.max(0, Math.floor(input.children || 0)))
  const hours = Math.min(12, Math.max(2, Math.floor(input.durationHours || 4)))
  const beerDrinkers = Math.min(adults, Math.max(0, Math.floor(input.beerDrinkers || 0)))
  const meatPrice = Math.max(10, Number.isFinite(input.meatPricePerKg) ? input.meatPricePerKg : 55)

  const durationFactor = hours >= 6 ? 1.25 : 1.0
  // Standard BBQ baseline: ~450g meat per adult, ~200g per child
  const totalMeatKg = Number((((adults * 0.45 + children * 0.2) * durationFactor)).toFixed(1))
  const beefKg = Number((totalMeatKg * 0.55).toFixed(1))
  const sausageKg = Number((totalMeatKg * 0.25).toFixed(1))
  const chickenPorkKg = Number(Math.max(0, totalMeatKg - beefKg - sausageKg).toFixed(1))

  // ~1 kg charcoal per 1 kg meat (rounded up to 3 kg bags)
  const charcoalKg = Math.ceil(totalMeatKg * 1.0)
  const charcoalBags3kg = Math.max(1, Math.ceil(charcoalKg / 3))

  // Drinks: ~1.5 L beer per beer drinker (4h), ~0.7 L soda/water per person
  const beerLiters = Number((beerDrinkers * 1.5 * durationFactor).toFixed(1))
  const beerCans350ml = Math.ceil((beerLiters * 1000) / 350)
  const nonAlcLiters = Number(((adults + children) * 0.7 * durationFactor).toFixed(1))
  const iceKg = Math.ceil((adults + children) * 0.5)
  const garlicBreadUnits = Math.ceil(adults * 1.5 + children)

  const estimatedMeatCost = totalMeatKg * meatPrice
  const estimatedCostPerAdult = estimatedMeatCost / adults

  return {
    totalPeople: adults + children,
    totalMeatKg,
    beefKg,
    sausageKg,
    chickenPorkKg,
    charcoalKg,
    charcoalBags3kg,
    beerLiters,
    beerCans350ml,
    nonAlcLiters,
    iceKg,
    garlicBreadUnits,
    estimatedMeatCost,
    estimatedCostPerAdult,
  }
}

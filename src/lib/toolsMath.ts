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

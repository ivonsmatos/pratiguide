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

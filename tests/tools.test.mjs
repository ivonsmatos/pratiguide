import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildBeeCalendar,
  buildBreach24hPlan,
  buildGenealogyCitation,
  buildHomeMaintenanceCalendar,
  calculateAcBtu,
  calculateBbqParty,
  calculateBeeHive,
  calculateBirthYearRange,
  calculateCompoundInterest,
  calculateFlooring,
  calculateFuelAndTrip,
  calculateHomelabPower,
  calculateHourlyRate,
  calculateLoanSacPrice,
  calculatePaint,
  calculatePassphraseEntropy,
  calculatePercentages,
  calculateUpsSizing,
  calculateZigbeeMesh,
  evaluateBackup321,
  generateSurnameVariants,
  SCAM_SCENARIOS,
  scoreScamQuiz,
} from '../src/lib/toolsMath.ts'

test('Paint calculator: 50 m2 minus 4 m2 openings, 2 coats, 10 m2/L, 10% waste', () => {
  const res = calculatePaint({
    areaM2: 50,
    openingsM2: 4,
    coats: 2,
    coverageM2PerL: 10,
    wastePct: 10,
  })
  assert.equal(res.netAreaM2, 46)
  assert.equal(res.totalPaintedAreaM2, 92)
  assert.equal(Number(res.litersExact.toFixed(2)), 9.2)
  assert.equal(Number(res.litersRecommended.toFixed(2)), 10.12)
  assert.ok(res.canPlan.totalBoughtL >= res.litersRecommended)
})

test('Bee hive calculator: Jatai in cold climate recommends INPA 12x12x7 with 2.5 cm wood', () => {
  const res = calculateBeeHive('jatai', 'frio', 'varanda')
  assert.equal(res.recommendedModel, 'INPA')
  assert.equal(res.spec.inpaBaseCm, 12)
  assert.equal(res.woodCm, 2.5)
  assert.equal(res.externalBaseCm, 17)
  assert.equal(res.spaceSuitable, true)
})

test('Bee hive calculator: Urucu-nordestina in hot quintal recommends Nordestina and flags balcony', () => {
  const resHot = calculateBeeHive('urucu-nordestina', 'quente', 'quintal')
  assert.equal(resHot.recommendedModel, 'Nordestina')
  assert.equal(resHot.spaceSuitable, true)

  const resBalcony = calculateBeeHive('urucu-nordestina', 'ameno', 'varanda')
  assert.equal(resBalcony.spaceSuitable, false)
})

test('Genealogy citation & birth year range', () => {
  const cit = buildGenealogyCitation(
    {
      sourceType: 'igreja',
      personName: 'João da Silva',
      eventType: 'Batismo',
      eventDate: '12/05/1898',
      place: 'Campinas, SP',
      archive: 'Matriz N. S. Conceição',
      book: '4',
      page: '94v',
      entry: '112',
      url: 'https://familysearch.org/example',
    },
    'pt',
  )
  assert.ok(cit.includes('Campinas, SP, Matriz N. S. Conceição'))
  assert.ok(cit.includes('Livro 4, fl. 94v, termo 112'))

  const range = calculateBirthYearRange(1921, 23)
  assert.equal(range.exactMin, 1897)
  assert.equal(range.exactMax, 1898)
  assert.equal(range.searchMin, 1895)
  assert.equal(range.searchMax, 1900)
})

test('Homelab power calculator: 35W 24h at R$ 1.00/kWh with 0% overhead', () => {
  const res = calculateHomelabPower({
    watts: 35,
    hoursPerDay: 24,
    ratePerKwh: 1.0,
    overheadPct: 0,
  })
  assert.equal(Number(res.kwhPerDay.toFixed(2)), 0.84)
  assert.equal(Number(res.kwhPerMonth.toFixed(2)), 25.57)
  assert.equal(Number(res.costPerMonth.toFixed(2)), 25.57)
  assert.equal(res.benchmarks.length, 4)
  assert.ok(res.benchmarks[0].deltaYear < 0)
})

test('Breach 24h plan: card_bank + email_account yields critical severity with P0 steps', () => {
  const plan = buildBreach24hPlan(['card_bank', 'email_account'])
  assert.equal(plan.severity, 'critical')
  assert.ok(plan.countsByWindow['15min'] >= 2)
  assert.ok(plan.steps.some((s) => s.id === 'lock-card-bank'))
  assert.ok(plan.steps.some((s) => s.id === 'secure-primary-email'))
})

test('Flooring calculator: 30 m2, 60x60cm, diagonal (15%), 1.44 m2/box', () => {
  const res = calculateFlooring({
    areaM2: 30,
    tileWidthCm: 60,
    tileLengthCm: 60,
    boxCoverageM2: 1.44,
    layoutPattern: 'diagonal',
  })
  assert.equal(res.wastePct, 15)
  assert.equal(Number(res.totalAreaWithWasteM2.toFixed(2)), 34.5)
  assert.equal(res.boxesNeeded, 24)
  assert.equal(res.mortarKgPerM2, 5)
  assert.equal(res.mortarBags20kg, 9)
})

test('Backup 3-2-1 planner: full hardened setup scores 100 and 0 gaps', () => {
  const full = evaluateBackup321({
    dataSizeTb: 4,
    hasLocalBackup: true,
    localMediumDiffers: true,
    hasOffsiteBackup: true,
    hasImmutableOrOffline: true,
    testedRestoreRecently: true,
  })
  assert.equal(full.score, 100)
  assert.equal(full.status, 'hardened_32110')
  assert.equal(full.gaps.length, 0)

  const risky = evaluateBackup321({
    dataSizeTb: 2,
    hasLocalBackup: false,
    localMediumDiffers: false,
    hasOffsiteBackup: false,
    hasImmutableOrOffline: false,
    testedRestoreRecently: false,
  })
  assert.equal(risky.status, 'at_risk')
  assert.ok(risky.gaps.length >= 4)
})

test('Zigbee mesh planner: 120 m2, 2 floors, concrete, 20 sensors needs >= 6 routers', () => {
  const res = calculateZigbeeMesh({
    areaM2: 120,
    floors: 2,
    wallType: 'concrete',
    batteryDevices: 20,
    routerDevices: 3,
    wifi24Busy: true,
  })
  assert.ok(res.recommendedRouters >= 6)
  assert.equal(res.suggestedChannel, 25)
  assert.equal(res.meshHealth, 'weak')
})

test('Home maintenance calendar: house with AC, roof and water tank includes all relevant tasks', () => {
  const cal = buildHomeMaintenanceCalendar({
    propertyType: 'house',
    hasGardenOrRoof: true,
    hasAc: true,
    hasWaterTank: true,
    climate: 'humid_coastal',
  })
  assert.ok(cal.tasks.some((t) => t.id === 'gutters-drains'))
  assert.ok(cal.tasks.some((t) => t.id === 'water-tank-clean'))
  assert.ok(cal.tasks.some((t) => t.id === 'ac-filter'))
  assert.ok(cal.tasks.some((t) => t.id === 'anti-mold-salt'))
})

test('Scam simulator quiz: perfect answers score 100% expert', () => {
  const answers = {}
  for (const s of SCAM_SCENARIOS) answers[s.id] = s.isScam
  const res = scoreScamQuiz(answers)
  assert.equal(res.correct, SCAM_SCENARIOS.length)
  assert.equal(res.pct, 100)
  assert.equal(res.level, 'expert')
})

test('Surname variants generator: Souza -> Sousa, Schmitt -> Schmit/Chmitt', () => {
  const souza = generateSurnameVariants('Souza')
  assert.ok(souza.variants.includes('Sousa'))
  const schmitt = generateSurnameVariants('Schmitt')
  assert.ok(schmitt.variants.includes('Schmit'))
})

test('Bee calendar generator: Jatai in Sul returns 4 seasons with winter caution', () => {
  const cal = buildBeeCalendar('jatai', 'sul')
  assert.equal(cal.seasons.length, 4)
  assert.ok(cal.avoidOpeningWindow.pt.includes('20 °C'))
})

test('AC BTU calculator: 12 m2 low sun, 2 people, 1 TV -> 8400 BTU -> 9000 BTU unit', () => {
  const res = calculateAcBtu({ areaM2: 12, sunExposure: 'low', people: 2, electronics: 1 })
  assert.equal(res.totalBtu, 8400)
  assert.equal(res.recommendedBtu, 9000)

  const hot = calculateAcBtu({ areaM2: 20, sunExposure: 'afternoon', people: 3, electronics: 2 })
  assert.equal(hot.totalBtu, 18800)
  assert.equal(hot.recommendedBtu, 24000)
})

test('Passphrase entropy: 6 words from 128-word pool with number -> strong/very_strong', () => {
  const res = calculatePassphraseEntropy({
    wordCount: 6,
    poolSize: 128,
    includeNumber: true,
    capitalize: true,
  })
  assert.ok(res.entropyBits >= 48)
  assert.ok(res.strength === 'strong' || res.strength === 'very_strong')
})

test('UPS sizing calculator: 300 W at PF 0.6 with 25% headroom -> >= 625 VA -> 800 VA tier', () => {
  const res = calculateUpsSizing({
    loadWatts: 300,
    powerFactor: 0.6,
    targetMinutes: 15,
    headroomPct: 25,
  })
  assert.equal(res.requiredWattsWithHeadroom, 375)
  assert.equal(res.minimumVa, 625)
  assert.equal(res.recommendedVa, 800)
  assert.ok(res.recommendedBatteryAh12V >= 10)
})

test('Hourly rate calculator: CLT 5000 + 800 benefits requires higher PJ revenue and freelance hourly rate', () => {
  const res = calculateHourlyRate({
    monthlyGross: 5000,
    monthlyBenefits: 800,
    hoursPerWeek: 40,
    commuteHoursPerWeek: 5,
    includeThirteenthAndVacation: true,
    freelanceTaxPct: 10,
    freelanceFixedCosts: 400,
    nonBillablePct: 20,
    vacationWeeksPerYear: 4,
  })
  assert.ok(res.pjMonthlyRevenueNeeded > 7000)
  assert.ok(res.freelanceHourlyMinimum > res.cltHourlyRealPackage)
  assert.ok(res.cltHourlyWithCommute < res.cltHourlyRealPackage)
})

test('Compound interest calculator: 10000 initial + 500/mo at 10% for 10 years', () => {
  const res = calculateCompoundInterest({
    initialAmount: 10000,
    monthlyContribution: 500,
    annualRatePct: 10,
    years: 10,
  })
  assert.equal(res.totalInvested, 70000)
  assert.ok(res.finalBalance > 120000)
  assert.equal(res.rows.length, 10)
})

test('Fuel & trip calculator: ethanol 4.00 (8.5 km/L) vs gas 6.20 (12 km/L) -> ethanol wins', () => {
  const res = calculateFuelAndTrip({
    ethanolPrice: 4.0,
    gasPrice: 6.2,
    ethanolKmPerL: 8.5,
    gasKmPerL: 12,
    distanceKm: 300,
    tolls: 40,
    passengers: 2,
  })
  assert.equal(res.winner, 'ethanol')
  assert.ok(res.costPerPassenger > 80)
})

test('Loan SAC vs Price: SAC pays less total interest than Price and extra amortization cuts months', () => {
  const res = calculateLoanSacPrice({
    principal: 300000,
    annualRatePct: 10.5,
    months: 240,
    extraMonthlyAmortization: 500,
  })
  assert.ok(res.sacTotalInterest < res.priceTotalInterest)
  assert.ok(res.monthsSaved > 50)
  assert.ok(res.interestSaved > 50000)
})

test('Percentage & Rule of Three: 15% of 200 = 30, 50/200 = 25%, rule of 3 (2->10, 5->25)', () => {
  const res = calculatePercentages({
    pctOfValPct: 15,
    pctOfValBase: 200,
    partVal: 50,
    wholeVal: 200,
    basePrice: 100,
    discountPct: 20,
    ruleA: 2,
    ruleB: 10,
    ruleC: 5,
  })
  assert.equal(res.pctOfResult, 30)
  assert.equal(res.whatPctResult, 25)
  assert.equal(res.priceAfterDiscount, 80)
  assert.equal(res.ruleOfThreeX, 25)
})

test('BBQ party calculator: 10 adults, 2 children, 4h -> 4.9 kg meat, charcoal & beer', () => {
  const res = calculateBbqParty({
    adults: 10,
    children: 2,
    durationHours: 4,
    beerDrinkers: 6,
    meatPricePerKg: 55,
  })
  assert.equal(res.totalMeatKg, 4.9)
  assert.ok(res.charcoalBags3kg >= 2)
  assert.ok(res.beerCans350ml >= 25)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildGenealogyCitation,
  calculateBeeHive,
  calculateBirthYearRange,
  calculatePaint,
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

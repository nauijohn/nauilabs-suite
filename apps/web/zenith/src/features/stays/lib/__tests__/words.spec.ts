import { describe, expect, it } from 'vitest'

import { quote } from '../pricing'
import { amenityLabel, skyWords } from '../sky'

describe('stay words and prices', () => {
  it('prices a stay as nights plus the cleaning fee', () => {
    expect(quote({ nightlyCents: 28_500, cleaningCents: 6_000 }, '2026-03-10', '2026-03-13')).toEqual({
      nights: 3,
      nightsCents: 85_500,
      cleaningCents: 6_000,
      totalCents: 91_500,
    })
  })

  it('names the sky and the amenities', () => {
    expect(skyWords(1).name).toBe('Pristine dark sky')
    expect(skyWords(3).name).toBe('Rural dark sky')
    expect(amenityLabel('fire-pit')).toBe('Fire pit')
    expect(amenityLabel('sauna')).toBe('sauna')
  })
})

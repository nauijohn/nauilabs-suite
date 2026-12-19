import { describe, expect, it } from 'vitest'

import { EXPLORE_TABS, parseTab } from '../explore'

describe('Explore tabs', () => {
  it('are Trending, Latest and People, in that order', () => {
    expect(EXPLORE_TABS.map((tab) => tab.label)).toEqual(['Trending', 'Latest', 'People'])
  })

  it('reads the tab from the URL, opening on Trending', () => {
    expect(parseTab(undefined)).toBe('trending')
    expect(parseTab('latest')).toBe('latest')
    expect(parseTab('people')).toBe('people')
    expect(parseTab('loudest')).toBe('trending')
  })
})

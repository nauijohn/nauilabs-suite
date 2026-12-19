import { describe, expect, it } from 'vitest'

import { backoffDelay, liveUrl } from '../live'

describe('reconnecting', () => {
  it('waits longer each time, up to a limit', () => {
    const steady = () => 0
    expect([0, 1, 2, 3, 4, 5, 6, 20].map((attempt) => backoffDelay(attempt, steady))).toEqual([500, 1000, 2000, 4000, 8000, 15000, 15000, 15000])
  })

  it('stretches the wait by up to a quarter', () => {
    expect(backoffDelay(1, () => 1)).toBe(1250)
    expect(backoffDelay(1, () => 0.5)).toBe(1125)
  })
})

describe('the live address', () => {
  it('follows the page: ws for http, wss for https', () => {
    expect(liveUrl('b1', { protocol: 'http:', host: 'localhost:4202' })).toBe('ws://localhost:4202/api/constellation/v1/boards/b1/live')
    expect(liveUrl('b 1', { protocol: 'https:', host: 'boards.example' })).toBe('wss://boards.example/api/constellation/v1/boards/b%201/live')
  })
})

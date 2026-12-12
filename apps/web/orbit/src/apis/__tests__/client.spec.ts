import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { createApi, makeRefreshOnce } from '../client'

/** An adapter answering from a status list, recording which paths were called. */
function scripted(statuses: number[]) {
  const calls: string[] = []
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    calls.push(`${config.baseURL ?? ''}${config.url ?? ''}`)
    const status = statuses.shift() ?? 200
    const response = { data: {}, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      throw Object.assign(new Error(`status ${status}`), { isAxiosError: true, config, response })
    }
    return response
  }
  return { adapter, calls }
}

describe('makeRefreshOnce', () => {
  it('shares one refresh between concurrent callers', async () => {
    const refresh = vi.fn<() => Promise<unknown>>(() => new Promise((resolve) => setTimeout(resolve, 5)))
    const once = makeRefreshOnce(refresh)
    const results = await Promise.all([once(), once(), once(), once()])
    expect(results).toEqual([true, true, true, true])
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('resolves false when the refresh fails, and allows a new attempt later', async () => {
    const refresh = vi.fn<() => Promise<unknown>>().mockRejectedValueOnce(new Error('401')).mockResolvedValueOnce({})
    const once = makeRefreshOnce(refresh)
    expect(await once()).toBe(false)
    expect(await once()).toBe(true)
    expect(refresh).toHaveBeenCalledTimes(2)
  })
})

describe('createApi', () => {
  it('refreshes once on a 401 and retries the request', async () => {
    const refresh = vi.fn<() => Promise<boolean>>(async () => true)
    const api = createApi('/api/platform/v1', refresh)
    const { adapter, calls } = scripted([401, 200])
    api.defaults.adapter = adapter
    const response = await api.get('/users/me')
    expect(response.status).toBe(200)
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(['/api/platform/v1/users/me', '/api/platform/v1/users/me'])
  })

  it('does not retry a second 401', async () => {
    const refresh = vi.fn<() => Promise<boolean>>(async () => true)
    const api = createApi('/api/platform/v1', refresh)
    api.defaults.adapter = scripted([401, 401]).adapter
    await expect(api.get('/users/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('gives up when the refresh fails', async () => {
    const api = createApi('/api/platform/v1', async () => false)
    const { adapter, calls } = scripted([401])
    api.defaults.adapter = adapter
    await expect(api.get('/users/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(calls).toHaveLength(1)
  })

  it.each(['/auth/login', '/auth/signup', '/auth/refresh', '/auth/logout'])(
    'never refreshes on %s: a 401 there is the real answer',
    async (path) => {
      const refresh = vi.fn<() => Promise<boolean>>(async () => true)
      const api = createApi('/api/platform/v1', refresh)
      api.defaults.adapter = scripted([401]).adapter
      await expect(api.post(path)).rejects.toMatchObject({ response: { status: 401 } })
      expect(refresh).not.toHaveBeenCalled()
    },
  )
})

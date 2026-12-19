import { describe, expect, it } from 'vitest'

import { safeRedirect } from '../safe-redirect'

describe('safeRedirect', () => {
  it.each(['/', '/posts/1', '/a?b=c#d'])('keeps same-site path %s', (path) => {
    expect(safeRedirect(path)).toBe(path)
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', undefined, 42])(
    'falls back for %s',
    (target) => {
      expect(safeRedirect(target)).toBe('/')
    },
  )
})

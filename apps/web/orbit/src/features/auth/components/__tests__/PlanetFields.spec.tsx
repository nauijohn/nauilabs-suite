import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PlanetFields } from '../PlanetFields'

describe('PlanetFields', () => {
  it("doesn't mark the handle as the login, so password managers save the email instead", () => {
    render(
      <PlanetFields
        idPrefix="t"
        handle=""
        displayName=""
        errors={{ handle: null, displayName: null }}
        onHandle={() => undefined}
        onDisplayName={() => undefined}
      />,
    )
    expect(screen.getByLabelText('Handle').getAttribute('autocomplete')).toBe('nickname')
    expect(screen.getByLabelText('Display name').getAttribute('autocomplete')).toBe('name')
  })
})

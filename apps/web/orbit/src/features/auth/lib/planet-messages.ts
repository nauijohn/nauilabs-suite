import { problemType } from '@nauilabs/contracts/platform/problems'
import { Bio, DisplayName, Handle } from '@nauilabs/contracts/orbit/profiles/requests'
import { Schema } from 'effect'

import { problemTypeOf } from '#lib/api-error'

import { commonFailure } from './messages'

/**
 * Words for setting up a planet (at sign-up, or later on /setup). The checks
 * run the backend's own schemas, so the two can't disagree.
 */
const passes = (schema: Schema.Codec<unknown, string>) => (value: string) =>
  Schema.decodeUnknownOption(schema)(value)._tag === 'Some'
const isHandle = passes(Handle)
const isDisplayName = passes(DisplayName)
const isBio = passes(Bio)

export function handleError(value: string): string | null {
  if (!value) return 'Choose a handle.'
  return isHandle(value) ? null : 'Use 3–20 letters, numbers or underscores.'
}

export function displayNameError(value: string): string | null {
  if (!value.trim()) return 'Enter the name people will see.'
  return isDisplayName(value) ? null : 'Use 50 characters or fewer.'
}

export function bioError(value: string): string | null {
  return isBio(value) ? null : 'Use 160 characters or fewer.'
}

export type PlanetFailureTarget = 'handle' | 'form'

/** What to show when creating a planet fails, and where: a taken handle belongs next to the handle field. */
export function profileFailure(error: unknown): { target: PlanetFailureTarget; message: string } {
  if (problemTypeOf(error) === problemType('handle-taken')) {
    return { target: 'handle', message: 'That handle is taken. Try another.' }
  }
  return { target: 'form', message: commonFailure(error) }
}

import { problemType } from '@nauilabs/contracts/platform/problems'
import { Email, PasswordInput } from '@nauilabs/contracts/platform/auth/requests'
import { Schema } from 'effect'

import { inHowLong, isUnreachable, problemTypeOf, retryAfterSeconds } from '#lib/api-error'

/**
 * Client-side checks run the same schemas the backend validates with, so the
 * two can't disagree; these functions only choose the words.
 */
const isEmail = (value: string) => Schema.decodeUnknownOption(Email)(value)._tag === 'Some'
const isPassword = (value: string) => Schema.decodeUnknownOption(PasswordInput)(value)._tag === 'Some'

export const PASSWORD_HINT = 'At least 8 characters.'

export function emailError(value: string): string | null {
  if (!value.trim()) return 'Enter your email address.'
  if (!isEmail(value)) return 'That doesn’t look like an email yet. Check for a missing @ or domain.'
  return null
}

export function newPasswordError(value: string): string | null {
  if (!value) return 'Choose a password.'
  if (value.length < 8) return 'Use at least 8 characters.'
  if (!isPassword(value)) return 'Use 128 characters or fewer.'
  return null
}

export function passwordError(value: string): string | null {
  return value ? null : 'Enter your password.'
}

export function termsError(accepted: boolean): string | null {
  return accepted ? null : 'Tick the box to agree before creating your account.'
}

export type FailureTarget = 'email' | 'form'

/** What to show when sign-in fails. Wrong email and wrong password get the same words, on purpose. */
export function signInFailure(error: unknown): string {
  const type = problemTypeOf(error)
  if (type === problemType('invalid-credentials')) {
    return 'That email and password don’t match an account. Check both and try again.'
  }
  return commonFailure(error)
}

/** What to show when sign-up fails, and where: a taken email belongs next to the email field. */
export function signUpFailure(error: unknown): { target: FailureTarget; message: string } {
  if (problemTypeOf(error) === problemType('email-taken')) {
    return { target: 'email', message: 'An account already uses this email. Sign in instead?' }
  }
  return { target: 'form', message: commonFailure(error) }
}

/** Rate limits, an unreachable API, anything else: the wording every auth and set-up form shares. */
export function commonFailure(error: unknown): string {
  if (problemTypeOf(error) === problemType('rate-limited')) {
    const wait = retryAfterSeconds(error)
    return wait === null ? 'Too many attempts. Wait a little and try again.' : `Too many attempts. Try again ${inHowLong(wait)}.`
  }
  if (isUnreachable(error)) return 'Can’t reach Orbit right now. Check your connection and try again.'
  return 'Something went wrong on our side. Try again in a moment.'
}

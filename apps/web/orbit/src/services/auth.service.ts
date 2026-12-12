import { UserResponse } from '@nauilabs/contracts/platform/users/user'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Schema } from 'effect'

import { platformApi } from '#apis/platform.api'
import { basicAuthHeader } from '#lib/basic-auth'

/** `/api/platform/v1/auth/*` and the signed-in user. The auth routes set httpOnly cookies. */

export type SessionUser = typeof UserResponse.Type

const decodeUser = Schema.decodeUnknownSync(UserResponse)

export const authKeys = {
  all: ['platform-auth'] as const,
  session: () => [...authKeys.all, 'session'] as const,
}

/**
 * `GET /users/me`: who is signed in. The cookies are httpOnly, so asking the
 * server is the only way to know; a 401 (after the api instance has tried one
 * refresh) means signed out, so it resolves `null` rather than failing.
 */
export function getSession() {
  return queryOptions({
    queryKey: authKeys.session(),
    queryFn: async (): Promise<SessionUser | null> => {
      try {
        const { data } = await platformApi.get<unknown>('/users/me')
        return decodeUser(data)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) return null
        throw error
      }
    },
    // Changes only through sign-in, sign-up and sign-out, which set it directly.
    staleTime: Infinity,
    retry: false,
  })
}

export interface Credentials {
  readonly email: string
  readonly password: string
}

/** `POST /auth/login`: HTTP Basic credentials in, both cookies and the user out. */
export function signIn() {
  return mutationOptions({
    mutationKey: [...authKeys.all, 'sign-in'],
    mutationFn: async ({ email, password }: Credentials) => {
      const { data } = await platformApi.post<unknown>('/auth/login', null, {
        headers: { Authorization: basicAuthHeader(email, password) },
      })
      return decodeUser(data)
    },
    onSuccess: (user, _input, _result, { client }) => client.setQueryData(authKeys.session(), user),
  })
}

/** `POST /auth/signup`: creates the account and signs it in (the response sets both cookies). */
export function signUp() {
  return mutationOptions({
    mutationKey: [...authKeys.all, 'sign-up'],
    mutationFn: async (input: Credentials) => {
      const { data } = await platformApi.post<unknown>('/auth/signup', input)
      return decodeUser(data)
    },
    onSuccess: (user, _input, _result, { client }) => client.setQueryData(authKeys.session(), user),
  })
}

/** `POST /auth/logout`: revokes the refresh token and clears the cookies. Idempotent. */
export function signOut() {
  return mutationOptions({
    mutationKey: [...authKeys.all, 'sign-out'],
    mutationFn: async () => {
      await platformApi.post('/auth/logout')
    },
  })
}

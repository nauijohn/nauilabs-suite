import { problemType } from '@nauilabs/contracts/platform/problems'
import { NewProfile } from '@nauilabs/contracts/orbit/profiles/requests'
import { Profile } from '@nauilabs/contracts/orbit/profiles/responses'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'
import { problemTypeOf } from '#lib/api-error'

/** `/api/orbit/v1/profiles`: planets. The API calls them profiles. */

export type Planet = typeof Profile.Type
export type NewPlanet = typeof NewProfile.Type

const decodeProfile = Schema.decodeUnknownSync(Profile)
const encodeNewProfile = Schema.encodeSync(NewProfile)

export const profileKeys = {
  all: ['orbit-profiles'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
}

/**
 * `GET /profiles/me`: your planet, or `null` when you haven't set one up yet
 * (404 `profile-not-found`). Any other failure throws.
 */
export function getMyProfile() {
  return queryOptions({
    queryKey: profileKeys.me(),
    queryFn: async (): Promise<Planet | null> => {
      try {
        const { data } = await orbitApi.get<unknown>('/profiles/me')
        return decodeProfile(data)
      } catch (error) {
        if (problemTypeOf(error) === problemType('profile-not-found')) return null
        throw error
      }
    },
    // Changes only through set-up, which writes it directly.
    staleTime: Infinity,
    retry: false,
  })
}

/** `POST /profiles/me`: set up your planet. */
export function createProfile() {
  return mutationOptions({
    mutationKey: [...profileKeys.all, 'create'],
    mutationFn: async (input: NewPlanet) => {
      const { data } = await orbitApi.post<unknown>('/profiles/me', encodeNewProfile(input))
      return decodeProfile(data)
    },
    onSuccess: (planet, _input, _result, { client }) => client.setQueryData(profileKeys.me(), planet),
  })
}

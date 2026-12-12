import { problemType } from '@nauilabs/contracts/platform/problems'
import { NewPlanet as NewPlanetSchema } from '@nauilabs/contracts/orbit/planets/requests'
import { Planet as PlanetSchema } from '@nauilabs/contracts/orbit/planets/responses'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'
import { problemTypeOf } from '#lib/api-error'

/** `/api/orbit/v1/planets`: your planet, and setting one up. */

export type Planet = typeof PlanetSchema.Type
export type NewPlanet = typeof NewPlanetSchema.Type

const decodePlanet = Schema.decodeUnknownSync(PlanetSchema)
const encodeNewPlanet = Schema.encodeSync(NewPlanetSchema)

export const planetKeys = {
  all: ['orbit-planets'] as const,
  me: () => [...planetKeys.all, 'me'] as const,
}

/**
 * `GET /planets/me`: your planet, or `null` when you haven't set one up yet
 * (404 `planet-not-found`). Any other failure throws.
 */
export function getMyPlanet() {
  return queryOptions({
    queryKey: planetKeys.me(),
    queryFn: async (): Promise<Planet | null> => {
      try {
        const { data } = await orbitApi.get<unknown>('/planets/me')
        return decodePlanet(data)
      } catch (error) {
        if (problemTypeOf(error) === problemType('planet-not-found')) return null
        throw error
      }
    },
    // Changes only through set-up, which writes it directly.
    staleTime: Infinity,
    retry: false,
  })
}

/** `POST /planets/me`: set up your planet. */
export function createPlanet() {
  return mutationOptions({
    mutationKey: [...planetKeys.all, 'create'],
    mutationFn: async (input: NewPlanet) => {
      const { data } = await orbitApi.post<unknown>('/planets/me', encodeNewPlanet(input))
      return decodePlanet(data)
    },
    onSuccess: (planet, _input, _result, { client }) => client.setQueryData(planetKeys.me(), planet),
  })
}

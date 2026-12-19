import { problemType } from '@nauilabs/contracts/platform/problems'
import { NewPlanet as NewPlanetSchema } from '@nauilabs/contracts/orbit/planets/requests'
import { Planet as PlanetSchema } from '@nauilabs/contracts/orbit/planets/responses'
import { mutationOptions, type QueryClient, queryOptions } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'
import { problemTypeOf } from '#lib/api-error'

/** `/api/orbit/v1/planets`: your planet, finding others (Explore's People tab), and orbiting them. */

export type Planet = typeof PlanetSchema.Type
export type NewPlanet = typeof NewPlanetSchema.Type

const decodePlanet = Schema.decodeUnknownSync(PlanetSchema)
const decodePlanets = Schema.decodeUnknownSync(Schema.Array(PlanetSchema))
const encodeNewPlanet = Schema.encodeSync(NewPlanetSchema)

export const planetKeys = {
  all: ['orbit-planets'] as const,
  me: () => [...planetKeys.all, 'me'] as const,
  /** One entry per search, as sent: trimmed. `''` is "the newest planets". */
  search: (query: string) => [...planetKeys.all, 'search', query.trim()] as const,
  /** A profile. Keyed by lowercase handle, as the server stores it. */
  byHandle: (handle: string) => [...planetKeys.all, 'handle', handle.toLowerCase()] as const,
  /** Who orbits a planet: the satellites on the Field's map. */
  satellites: (handle: string) => [...planetKeys.all, 'satellites', handle.toLowerCase()] as const,
}

const handlePath = (handle: string) => `/planets/handle/${encodeURIComponent(handle)}`

/** A missing planet won't appear by asking again; anything else gets the usual retries. */
const retryUnlessMissing = (failureCount: number, error: Error) =>
  failureCount < 3 && !(isAxiosError(error) && error.response?.status === 404)

/**
 * Puts the server's answer to an orbit or leave-orbit everywhere that planet
 * is cached: its profile and every search it appears in. Your own planet's
 * "orbiting" count changed too, so it is fetched again.
 */
function swapPlanet(client: QueryClient, updated: Planet) {
  client.setQueriesData<ReadonlyArray<Planet>>({ queryKey: [...planetKeys.all, 'search'] }, (found) =>
    found?.map((planet) => (planet.userId === updated.userId ? updated : planet)),
  )
  client.setQueryData(planetKeys.byHandle(updated.handle), updated)
  return client.invalidateQueries({ queryKey: planetKeys.me(), exact: true })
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

/** `GET /planets?q=`: the people search. An empty box sends no `q`, and the server answers with the newest planets. */
export function searchPlanets(query: string) {
  const q = query.trim()
  return queryOptions({
    queryKey: planetKeys.search(q),
    queryFn: async (): Promise<ReadonlyArray<Planet>> => {
      const { data } = await orbitApi.get<unknown>('/planets', { params: q === '' ? {} : { q } })
      return decodePlanets(data)
    },
  })
}

/** `GET /planets/handle/:handle`: a profile, or `null` when there's no planet by that handle. */
export function getPlanet(handle: string) {
  return queryOptions({
    queryKey: planetKeys.byHandle(handle),
    queryFn: async (): Promise<Planet | null> => {
      try {
        const { data } = await orbitApi.get<unknown>(handlePath(handle))
        return decodePlanet(data)
      } catch (error) {
        if (problemTypeOf(error) === problemType('planet-not-found')) return null
        throw error
      }
    },
    retry: retryUnlessMissing,
  })
}

/** `GET /planets/handle/:handle/satellites`: who orbits a planet, the latest to join first (the server sends at most 24). */
export function getSatellites(handle: string) {
  return queryOptions({
    queryKey: planetKeys.satellites(handle),
    queryFn: async (): Promise<ReadonlyArray<Planet>> => {
      const { data } = await orbitApi.get<unknown>(`${handlePath(handle)}/satellites`)
      return decodePlanets(data)
    },
    retry: retryUnlessMissing,
  })
}

/** `POST /planets/handle/:handle/orbit`: start orbiting a planet. Doing it twice changes nothing. */
export function orbitPlanet() {
  return mutationOptions({
    mutationKey: [...planetKeys.all, 'orbit'],
    mutationFn: async (handle: string) => {
      const { data } = await orbitApi.post<unknown>(`${handlePath(handle)}/orbit`)
      return decodePlanet(data)
    },
    onSuccess: (planet, _handle, _result, { client }) => swapPlanet(client, planet),
  })
}

/** `DELETE /planets/handle/:handle/orbit`: leave a planet's orbit. Leaving twice changes nothing. */
export function leaveOrbit() {
  return mutationOptions({
    mutationKey: [...planetKeys.all, 'leave-orbit'],
    mutationFn: async (handle: string) => {
      const { data } = await orbitApi.delete<unknown>(`${handlePath(handle)}/orbit`)
      return decodePlanet(data)
    },
    onSuccess: (planet, _handle, _result, { client }) => swapPlanet(client, planet),
  })
}

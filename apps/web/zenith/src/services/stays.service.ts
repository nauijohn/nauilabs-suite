import { IsoDate } from '@nauilabs/contracts/zenith/stays/requests'
import { Stay as StaySchema } from '@nauilabs/contracts/zenith/stays/responses'
import { queryOptions } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Schema } from 'effect'

import { zenithApi } from '#apis/zenith.api'
import type { BrowseSearch } from '#lib/search'

/** `/api/zenith/v1/stays`: the catalogue and which nights are taken. All public. */

export type Stay = typeof StaySchema.Type

const decodeStay = Schema.decodeUnknownSync(StaySchema)
const decodeStays = Schema.decodeUnknownSync(Schema.Array(StaySchema))
const decodeNights = Schema.decodeUnknownSync(Schema.Array(IsoDate))

export const stayKeys = {
  all: ['zenith-stays'] as const,
  /** One entry per search, as sent. */
  search: (search: BrowseSearch) =>
    [...stayKeys.all, 'search', search.q ?? '', search.checkIn ?? '', search.checkOut ?? '', search.guests ?? 0] as const,
  bySlug: (slug: string) => [...stayKeys.all, 'slug', slug] as const,
  bookedNights: (slug: string) => [...stayKeys.all, 'booked-nights', slug] as const,
}

/** A missing stay won't appear by asking again; anything else gets the usual retries. */
const retryUnlessMissing = (failureCount: number, error: Error) =>
  failureCount < 3 && !(isAxiosError(error) && error.response?.status === 404)

/** `GET /stays`: the catalogue, narrowed. With dates, only stays free for every night come back. */
export function searchStays(search: BrowseSearch) {
  return queryOptions({
    queryKey: stayKeys.search(search),
    queryFn: async (): Promise<ReadonlyArray<Stay>> => {
      const params = {
        ...(search.q ? { q: search.q } : {}),
        ...(search.checkIn && search.checkOut ? { checkIn: search.checkIn, checkOut: search.checkOut } : {}),
        ...(search.guests ? { guests: search.guests } : {}),
      }
      const { data } = await zenithApi.get<unknown>('/stays', { params })
      return decodeStays(data)
    },
  })
}

/** `GET /stays/:slug`: one stay, or `null` when there is none by that slug. */
export function getStay(slug: string) {
  return queryOptions({
    queryKey: stayKeys.bySlug(slug),
    queryFn: async (): Promise<Stay | null> => {
      try {
        const { data } = await zenithApi.get<unknown>(`/stays/${encodeURIComponent(slug)}`)
        return decodeStay(data)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null
        throw error
      }
    },
    retry: retryUnlessMissing,
  })
}

/**
 * `GET /stays/:slug/booked-nights`: the nights the calendar greys out. Other
 * people book while you look, so this goes stale quickly and is fetched again
 * whenever the window regains focus.
 */
export function getBookedNights(slug: string) {
  return queryOptions({
    queryKey: stayKeys.bookedNights(slug),
    queryFn: async (): Promise<ReadonlyArray<string>> => {
      const { data } = await zenithApi.get<unknown>(`/stays/${encodeURIComponent(slug)}/booked-nights`)
      return decodeNights(data)
    },
    staleTime: 10_000,
    retry: retryUnlessMissing,
  })
}

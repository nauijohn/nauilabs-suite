import type { EditCard, JoinBoard, NewBoard } from '@nauilabs/contracts/constellation/boards/requests'
import { BoardEvent, BoardSnapshot, BoardSummary, Card, Invite } from '@nauilabs/contracts/constellation/boards/responses'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Schema } from 'effect'

import { constellationApi } from '#apis/constellation.api'

/** `/api/constellation/v1`: boards, and the changes made to them. */

export type { BoardEvent, BoardSnapshot, BoardSummary, Card, Invite }

const decodeSummaries = Schema.decodeUnknownSync(Schema.Array(BoardSummary))
const decodeSummary = Schema.decodeUnknownSync(BoardSummary)
const decodeSnapshot = Schema.decodeUnknownSync(BoardSnapshot)
const decodeInvite = Schema.decodeUnknownSync(Invite)
const decodeEvent = Schema.decodeUnknownSync(BoardEvent)
const decodeEdit = Schema.decodeUnknownSync(Schema.Struct({ card: Card, event: Schema.NullOr(BoardEvent) }))

export const boardKeys = {
  all: ['constellation', 'boards'] as const,
  list: () => [...boardKeys.all, 'list'] as const,
  byId: (id: string) => [...boardKeys.all, 'board', id] as const,
  invite: (code: string) => [...boardKeys.all, 'invite', code] as const,
}

const notFound = (error: unknown) => isAxiosError(error) && error.response?.status === 404

/** `GET /boards`: the boards you are on. */
export function getBoards() {
  return queryOptions({
    queryKey: boardKeys.list(),
    queryFn: async () => decodeSummaries((await constellationApi.get<unknown>('/boards')).data),
  })
}

/** Loads a board as it is now. Null when there is no such board, or you aren't on it. */
export async function fetchBoard(id: string): Promise<BoardSnapshot | null> {
  try {
    return decodeSnapshot((await constellationApi.get<unknown>(`/boards/${encodeURIComponent(id)}`)).data)
  } catch (error) {
    if (notFound(error)) return null
    throw error
  }
}

/**
 * `GET /boards/:id`: everything on a board. While the board is open, the live
 * connection keeps this entry up to date by applying events to it
 * (features/board/hooks/useLiveBoard), so it is only fetched again to catch up.
 */
export function getBoard(id: string) {
  return queryOptions({
    queryKey: boardKeys.byId(id),
    queryFn: () => fetchBoard(id),
    refetchOnWindowFocus: false,
  })
}

/** `GET /invites/:code`: what an invite link leads to. Null when the code is wrong. */
export function getInvite(code: string) {
  return queryOptions({
    queryKey: boardKeys.invite(code),
    queryFn: async (): Promise<Invite | null> => {
      try {
        return decodeInvite((await constellationApi.get<unknown>(`/invites/${encodeURIComponent(code)}`)).data)
      } catch (error) {
        if (notFound(error)) return null
        throw error
      }
    },
  })
}

/** `POST /boards` */
export function createBoard() {
  return mutationOptions({
    mutationKey: [...boardKeys.all, 'create'],
    mutationFn: async (input: NewBoard) => decodeSummary((await constellationApi.post<unknown>('/boards', input)).data),
    onSuccess: (_board, _input, _result, { client }) => client.invalidateQueries({ queryKey: boardKeys.list() }),
  })
}

/** `POST /boards/join` */
export function joinBoard() {
  return mutationOptions({
    mutationKey: [...boardKeys.all, 'join'],
    mutationFn: async (input: JoinBoard) => decodeSummary((await constellationApi.post<unknown>('/boards/join', input)).data),
    onSuccess: (_board, _input, _result, { client }) => client.invalidateQueries({ queryKey: boardKeys.all }),
  })
}

/**
 * The requests that change a board. Each answers the event the server also
 * sends to everyone watching; the caller applies it like any other event.
 */
export function boardRequests(boardId: string) {
  const base = `/boards/${encodeURIComponent(boardId)}`
  const event = async (request: Promise<{ data: unknown }>) => decodeEvent((await request).data)
  return {
    rename: (name: string) => event(constellationApi.patch(base, { name })),
    remove: () => event(constellationApi.delete(base)),
    addList: (title: string) => event(constellationApi.post(`${base}/lists`, { title })),
    renameList: (listId: string, title: string) => event(constellationApi.patch(`${base}/lists/${listId}`, { title })),
    moveList: (listId: string, beforeId: string | null) => event(constellationApi.post(`${base}/lists/${listId}/move`, { beforeId })),
    removeList: (listId: string) => event(constellationApi.delete(`${base}/lists/${listId}`)),
    addCard: (listId: string, title: string) => event(constellationApi.post(`${base}/cards`, { listId, title })),
    moveCard: (cardId: string, listId: string, beforeId: string | null) =>
      event(constellationApi.post(`${base}/cards/${cardId}/move`, { listId, beforeId })),
    removeCard: (cardId: string) => event(constellationApi.delete(`${base}/cards/${cardId}`)),
    editCard: async (cardId: string, edit: EditCard) => decodeEdit((await constellationApi.patch<unknown>(`${base}/cards/${cardId}`, edit)).data),
  }
}

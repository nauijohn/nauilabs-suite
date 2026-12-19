import type { ClientMessage } from '@nauilabs/contracts/constellation/boards/live'
import type { EditCard } from '@nauilabs/contracts/constellation/boards/requests'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { applyEvent, type Board, type BoardEvent, type Card, describeEvent, moveCardLocally, neighbourMove, removeCardLocally } from '#lib/board'
import { createStore, type Store } from '#lib/store'
import { boardKeys, boardRequests, fetchBoard } from '#services/boards.service'

import { connectLive, type LiveStatus, liveUrl } from '../lib/live'
import { changeFailure, conflictingCard } from '../lib/messages'
import { NOBODY, type Presence, presenceReducer } from '../lib/presence'

export type EditResult = { readonly saved: true } | { readonly saved: false; readonly theirs: Card }

export interface BoardActions {
  readonly renameBoard: (name: string) => Promise<void>
  /** Resolves true once the board is gone. */
  readonly removeBoard: () => Promise<boolean>
  readonly addList: (title: string) => Promise<void>
  readonly renameList: (listId: string, title: string) => Promise<void>
  readonly moveList: (listId: string, direction: 'left' | 'right') => Promise<void>
  readonly removeList: (listId: string) => Promise<void>
  readonly addCard: (listId: string, title: string) => Promise<void>
  readonly moveCard: (cardId: string, listId: string, beforeId: string | null) => Promise<void>
  readonly removeCard: (cardId: string) => Promise<void>
  /** Saves a card's text, or answers the other person's version when they saved first. Throws on any other failure. */
  readonly editCard: (cardId: string, edit: EditCard) => Promise<EditResult>
}

export interface LiveBoard {
  readonly status: LiveStatus
  readonly presence: Store<Presence>
  /** Tells the others where this pointer is, or which card it is holding. */
  readonly say: (message: ClientMessage) => void
  readonly actions: BoardActions
  /** A change that didn't go through, to show until dismissed. */
  readonly notice: string | null
  readonly dismissNotice: () => void
  /** The last thing someone else did, in words, for screen readers. */
  readonly announcement: string
  /** Cards someone else changed a moment ago, and that person's colour. */
  readonly arrivals: Readonly<Record<string, number>>
}

/** How long a card someone else just changed stays marked. */
const ARRIVAL_MS = 1200

/**
 * Keeps one board in step with the server and with everyone else on it.
 *
 * The board lives in the query cache. It changes in exactly two ways: a
 * server event is applied to it (`receive`), or a guess is written over it
 * just before a request is sent, so that a dragged card stays where it was
 * dropped. Events arrive twice for our own changes (the answer to the request
 * and the live connection); the second is recognised by its number and
 * dropped. A missed number means something was lost, and the board is loaded
 * again.
 */
export function useLiveBoard(boardId: string): LiveBoard {
  const client = useQueryClient()
  const key = useMemo(() => boardKeys.byId(boardId), [boardId])
  const requests = useMemo(() => boardRequests(boardId), [boardId])
  const presence = useMemo(() => createStore<Presence>(NOBODY), [boardId]) // oxlint-disable-line react-hooks/exhaustive-deps -- a new board starts with nobody

  const [status, setStatus] = useState<LiveStatus>('connecting')
  const [notice, setNotice] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [arrivals, setArrivals] = useState<Readonly<Record<string, number>>>({})
  const connection = useRef<ReturnType<typeof connectLive> | null>(null)

  const reload = useCallback(() => client.invalidateQueries({ queryKey: key }), [client, key])

  const receive = useCallback(
    (event: BoardEvent, fromOthers: boolean) => {
      const current = client.getQueryData<Board | null>(key)
      if (!current) return
      const result = applyEvent(current, event)
      if (result.status === 'old') return
      if (result.status === 'gap') return void reload()
      if (result.status === 'deleted') {
        client.setQueryData(key, null)
        return void client.invalidateQueries({ queryKey: boardKeys.list() })
      }
      client.setQueryData(key, result.board)

      if (!fromOthers || event.by === current.you) return
      setAnnouncement(describeEvent(current, event) ?? '')
      if (event.change.type !== 'cards.changed') return
      const colour = current.members.find((member) => member.userId === event.by)?.colour ?? 0
      const ids = event.change.cards.map((card) => card.id)
      setArrivals((marked) => ({ ...marked, ...Object.fromEntries(ids.map((id) => [id, colour])) }))
      setTimeout(() => setArrivals((marked) => Object.fromEntries(Object.entries(marked).filter(([id]) => !ids.includes(id)))), ARRIVAL_MS)
    },
    [client, key, reload],
  )

  useEffect(() => {
    const live = connectLive({
      url: liveUrl(boardId, window.location),
      onStatus: (next) => {
        setStatus(next)
        if (next !== 'live') presence.setState(NOBODY, true)
      },
      onMessage: (message) => {
        if (message.type === 'event') return receive(message.event, true)
        presence.setState((state) => presenceReducer(state, message), true)
        // The server's latest change is ahead of ours: something happened while we were connecting.
        if (message.type === 'hello' && message.seq > (client.getQueryData<Board | null>(key)?.seq ?? Infinity)) void reload()
      },
      resync: async () => {
        const board = await fetchBoard(boardId)
        client.setQueryData(key, board)
        return board !== null
      },
    })
    connection.current = live
    return () => {
      connection.current = null
      live.close()
    }
  }, [boardId, client, key, presence, receive, reload])

  const say = useCallback((message: ClientMessage) => connection.current?.send(message), [])

  const actions = useMemo<BoardActions>(() => {
    /** Writes a guess, sends the request, applies its event. A failure puts back what the server has and says so. */
    const change = async (request: () => Promise<BoardEvent>, guess?: (board: Board) => Board): Promise<boolean> => {
      if (guess) client.setQueryData<Board | null>(key, (board) => (board ? guess(board) : board))
      try {
        receive(await request(), false)
        return true
      } catch (error) {
        setNotice(changeFailure(error))
        await reload()
        return false
      }
    }
    const board = () => client.getQueryData<Board | null>(key) ?? null

    return {
      renameBoard: async (name) => {
        if (await change(() => requests.rename(name))) void client.invalidateQueries({ queryKey: boardKeys.list() })
      },
      removeBoard: () => change(() => requests.remove()),
      addList: async (title) => void (await change(() => requests.addList(title))),
      renameList: async (listId, title) =>
        void (await change(
          () => requests.renameList(listId, title),
          (current) => ({ ...current, lists: current.lists.map((list) => (list.id === listId ? { ...list, title } : list)) }),
        )),
      moveList: async (listId, direction) => {
        const current = board()
        const move = current && neighbourMove(current, listId, direction)
        if (move) await change(() => requests.moveList(listId, move.beforeId))
      },
      removeList: async (listId) => void (await change(() => requests.removeList(listId))),
      addCard: async (listId, title) => void (await change(() => requests.addCard(listId, title))),
      moveCard: async (cardId, listId, beforeId) =>
        void (await change(
          () => requests.moveCard(cardId, listId, beforeId),
          (current) => moveCardLocally(current, cardId, listId, beforeId),
        )),
      removeCard: async (cardId) =>
        void (await change(
          () => requests.removeCard(cardId),
          (current) => removeCardLocally(current, cardId),
        )),
      editCard: async (cardId, edit) => {
        try {
          const { event } = await requests.editCard(cardId, edit)
          if (event) receive(event, false)
          return { saved: true }
        } catch (error) {
          const theirs = conflictingCard(error)
          if (theirs) return { saved: false, theirs }
          throw error
        }
      },
    }
  }, [client, key, receive, reload, requests])

  const dismissNotice = useCallback(() => setNotice(null), [])
  return { status, presence, say, actions, notice, dismissNotice, announcement, arrivals }
}

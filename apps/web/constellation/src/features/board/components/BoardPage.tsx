import { PointerActivationConstraints } from '@dnd-kit/dom'
import { move } from '@dnd-kit/helpers'
import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/react'
import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { TooltipProvider } from '@nauilabs/ui/components/tooltip'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlertIcon, SearchXIcon, XIcon } from 'lucide-react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'

import { PageMessage } from '#components/PageMessage'
import { type Board, type CardOrder, cardsUnder, listsInOrder, orderOf, placeOf } from '#lib/board'
import { useStore } from '#lib/store'
import { getBoard } from '#services/boards.service'

import { useLiveBoard } from '../hooks/useLiveBoard'
import { holdersOf } from '../lib/presence'
import { AddInline } from './AddInline'
import { BoardHeader } from './BoardHeader'
import { CardDialog } from './CardDialog'
import { CardTile } from './CardTile'
import { CursorLayer } from './CursorLayer'
import { ListColumn } from './ListColumn'

/** A board: loaded once over HTTP, then kept in step by its live connection. */
export function BoardPage({ boardId, onLeave }: { boardId: string; onLeave: () => void }) {
  const query = useQuery(getBoard(boardId))

  // Once a board is on screen it stays there: a failed catch-up (the connection is down) must not replace it.
  if (query.data !== undefined && query.data !== null) return <LiveBoardView board={query.data} onLeave={onLeave} />
  if (query.isPending) {
    return (
      <div className="flex gap-4 p-6" aria-busy="true" aria-label="Loading the board">
        <Skeleton className="h-72 w-72" />
        <Skeleton className="h-52 w-72" />
        <Skeleton className="h-64 w-72" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" className="m-6 max-w-lg">
        <CircleAlertIcon />
        <AlertTitle>This board didn’t load</AlertTitle>
        <AlertDescription>Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }
  return (
    <PageMessage icon={<SearchXIcon />} title="There’s no board here" action={<Link to="/" className={buttonVariants({ variant: 'outline' })}>Your boards</Link>}>
      It may have been deleted, or you haven’t been invited to it. Ask for its invite link.
    </PageMessage>
  )
}

/**
 * A card is also a button: pressing it opens it. So a drag starts only once
 * the pointer has moved a little, or a finger has rested on the card, and a
 * plain press stays a click.
 */
const SENSORS = [
  PointerSensor.configure({
    activationConstraints: (event) =>
      event.pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
  }),
  KeyboardSensor,
]

/** How often this tab says where its pointer is. */
const POINTER_EVERY_MS = 50

function LiveBoardView({ board, onLeave }: { board: Board; onLeave: () => void }) {
  const live = useLiveBoard(board.id)
  const { actions, say } = live
  const [openCardId, setOpenCardId] = useState<string | null>(null)
  const holding = useStore(live.presence, (state) => state.holding)
  const people = useStore(live.presence, (state) => state.people)
  const presenceNow = { you: null, people, pointers: {}, holding }

  // While a card is being dragged, the columns show the order the drag has made so far.
  // It lives in React state (not left to the drag library to shuffle elements), so that
  // React always knows where every card's element is. The ref is the same value, for the
  // drag handlers: several can run between two renders.
  const [dragOrder, setDragOrder] = useState<CardOrder | null>(null)
  const dragging = useRef<Record<string, string[]> | null>(null)

  const lists = listsInOrder(board)
  const openCard = openCardId === null ? undefined : board.cards.find((card) => card.id === openCardId)

  // Tell the others which card this tab has open, and when it lets go.
  useEffect(() => {
    if (openCardId === null) return
    say({ type: 'holding', cardId: openCardId })
    return () => say({ type: 'holding', cardId: null })
  }, [openCardId, say])

  // Pointer positions are measured from the top left of the board's own content, so they
  // mean the same thing in every window, whatever its size and however far it has scrolled.
  const content = useRef<HTMLDivElement>(null)
  const lastSent = useRef(0)
  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch' || content.current === null) return
    const now = performance.now()
    if (now - lastSent.current < POINTER_EVERY_MS) return
    lastSent.current = now
    const box = content.current.getBoundingClientRect()
    say({ type: 'pointer', at: { x: Math.max(0, event.clientX - box.left), y: Math.max(0, event.clientY - box.top) } })
  }

  return (
    <TooltipProvider>
      <BoardHeader board={board} presence={live.presence} status={live.status} actions={actions} onDeleted={onLeave} />

      {live.notice && (
        <Alert variant="destructive" className="mx-4 mt-3 w-auto sm:mx-6">
          <CircleAlertIcon />
          <AlertDescription className="flex items-start justify-between gap-3">
            {live.notice}
            <Button variant="ghost" size="icon-sm" aria-label="Dismiss" className="-my-1 shrink-0" onClick={live.dismissNotice}>
              <XIcon />
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <p aria-live="polite" className="sr-only">
        {live.announcement}
      </p>

      <div className="min-h-0 flex-1 overflow-auto" onPointerMove={onPointerMove} onPointerLeave={() => say({ type: 'pointer', at: null })}>
        <div ref={content} className="relative flex h-full min-w-max items-start gap-3 p-4 sm:p-6">
          <DragDropProvider
            sensors={SENSORS}
            onDragStart={(event) => {
              const { source } = event.operation
              if (!source) return
              dragging.current = orderOf(board)
              setDragOrder(dragging.current)
              say({ type: 'holding', cardId: String(source.id) })
            }}
            onDragOver={(event) => {
              if (dragging.current === null) return
              dragging.current = move(dragging.current, event)
              setDragOrder(dragging.current)
            }}
            onDragEnd={(event) => {
              const order = dragging.current
              const { source } = event.operation
              dragging.current = null
              say({ type: 'holding', cardId: null })
              if (!event.canceled && source && order) {
                const cardId = String(source.id)
                const to = placeOf(order, cardId)
                const from = placeOf(orderOf(board), cardId)
                // Writes its guess to the board before this returns, so the card doesn't jump back for a frame.
                if (to && from && (to.listId !== from.listId || to.beforeId !== from.beforeId)) void actions.moveCard(cardId, to.listId, to.beforeId)
              }
              setDragOrder(null)
            }}
          >
            {lists.map((list, at) => {
              const cards = cardsUnder(board, list.id, dragOrder)
              return (
                <ListColumn key={list.id} list={list} cardCount={cards.length} first={at === 0} last={at === lists.length - 1} actions={actions}>
                  {cards.map((card, index) => (
                    <CardTile
                      key={card.id}
                      card={card}
                      listId={list.id}
                      index={index}
                      holders={holdersOf(presenceNow, card.id, board.you)}
                      arrivedFrom={live.arrivals[card.id]}
                      onOpen={setOpenCardId}
                    />
                  ))}
                </ListColumn>
              )
            })}
          </DragDropProvider>
          <AddInline label="Add a list" placeholder="List name" maxLength={60} onAdd={actions.addList} className="w-72 shrink-0" />
          <CursorLayer presence={live.presence} />
        </div>
      </div>

      {openCard && (
        <CardDialog
          key={openCard.id}
          card={openCard}
          listTitle={board.lists.find((list) => list.id === openCard.listId)?.title ?? 'this board'}
          editors={holdersOf(presenceNow, openCard.id, board.you).map((person) => person.name)}
          actions={actions}
          onClose={() => setOpenCardId(null)}
        />
      )}
    </TooltipProvider>
  )
}

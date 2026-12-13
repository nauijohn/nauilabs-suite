import { problemType } from '@nauilabs/contracts/platform/problems'
import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@nauilabs/ui/components/card'
import { Field, FieldDescription, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlertIcon, LinkIcon } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'

import { PageMessage } from '#components/PageMessage'
import { problemTypeOf } from '#lib/api-error'
import { nameFromEmail } from '#lib/members'
import { getSession } from '#services/auth.service'
import { getInvite, joinBoard } from '#services/boards.service'

import { plural } from '../lib/words'

/** Where an invite link lands: the board's name, and a button to join it. */
export function JoinPage({ code, onJoined }: { code: string; onJoined: (boardId: string) => void }) {
  const invite = useQuery(getInvite(code))
  const session = useQuery(getSession())
  const join = useMutation(joinBoard())
  const [displayName, setDisplayName] = useState(() => nameFromEmail(session.data?.email ?? ''))

  // Already on the board: the link is just a way in.
  const boardId = invite.data?.joined ? invite.data.boardId : null
  useEffect(() => {
    if (boardId !== null) onJoined(boardId)
  }, [boardId, onJoined])

  if (invite.isPending || boardId !== null) {
    return <Skeleton className="mx-auto mt-16 h-64 w-full max-w-md" aria-busy="true" aria-label="Loading the invite" />
  }
  if (invite.isError) {
    return (
      <Alert variant="destructive" className="mx-auto mt-16 max-w-md">
        <CircleAlertIcon />
        <AlertTitle>This invite didn’t load</AlertTitle>
        <AlertDescription>Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }
  if (invite.data === null) {
    return (
      <PageMessage icon={<LinkIcon />} title="This invite link doesn’t work" action={<Link to="/" className={buttonVariants({ variant: 'outline' })}>Your boards</Link>}>
        The board may have been deleted, or the link was cut short. Ask for it again.
      </PageMessage>
    )
  }

  const { boardName, members } = invite.data
  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (displayName.trim() === '' || join.isPending) return
    join.mutate({ code, displayName: displayName.trim() }, { onSuccess: (board) => onJoined(board.id) })
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-12">
      <Card className="mx-auto max-w-md motion-safe:animate-rise">
        <form onSubmit={onSubmit} className="contents">
          <CardHeader>
            <CardDescription>You’ve been invited to</CardDescription>
            <CardTitle className="text-2xl">{boardName}</CardTitle>
            <CardDescription>{plural(members, 'person', 'people')} on it so far.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field>
              <FieldLabel htmlFor="join-name">Your name on this board</FieldLabel>
              <Input
                id="join-name"
                className="h-10"
                maxLength={30}
                autoComplete="nickname"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <FieldDescription>What the others will see beside your pointer. Your email is never shown.</FieldDescription>
            </Field>
            {join.isError && (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>
                  {problemTypeOf(join.error) === problemType('board-full')
                    ? 'This board has as many people as it can hold.'
                    : 'You weren’t added to the board. Try again in a moment.'}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" size="lg" className="w-full" disabled={displayName.trim() === '' || join.isPending}>
              {join.isPending && <Spinner />}
              {join.isPending ? 'Joining…' : 'Join the board'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

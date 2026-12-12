import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { FieldGroup } from '@nauilabs/ui/components/field'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { safeRedirect } from '#lib/safe-redirect'
import { createProfile } from '#services/profiles.service'

import { bioError, displayNameError, handleError, profileFailure } from '../lib/planet-messages'
import { AuthShell } from './AuthShell'
import { ErrorSummary } from './ErrorSummary'
import { PlanetFields } from './PlanetFields'

/**
 * Set up your planet: for accounts that don't have one yet (made in another
 * NauiLabs app, or before Orbit asked for a handle), and for sign-ups whose
 * handle step failed, arriving with their input prefilled.
 */
export function PlanetSetupPage({
  initialHandle = '',
  initialDisplayName = '',
  redirect,
}: {
  initialHandle?: string
  initialDisplayName?: string
  redirect?: string
}) {
  const navigate = useNavigate()
  const create = useMutation(createProfile())
  const [handle, setHandle] = useState(initialHandle)
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [bio, setBio] = useState('')
  const [attempted, setAttempted] = useState(false)

  const failure = create.isError ? profileFailure(create.error) : null
  const errors = {
    handle: (attempted ? handleError(handle) : null) ?? (failure?.target === 'handle' ? failure.message : null),
    displayName: attempted ? displayNameError(displayName) : null,
    bio: attempted ? bioError(bio) : null,
  }
  const invalid = (
    [
      ['setup-handle', 'Handle', errors.handle],
      ['setup-name', 'Display name', errors.displayName],
      ['setup-bio', 'Bio', errors.bio],
    ] as const
  ).filter(([, , error]) => error !== null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (handleError(handle) || displayNameError(displayName) || bioError(bio)) return
    create.mutate(
      { handle, displayName: displayName.trim(), ...(bio.trim() ? { bio: bio.trim() } : {}) },
      { onSuccess: () => navigate({ href: safeRedirect(redirect), replace: true }) },
    )
  }

  return (
    <AuthShell
      title={
        <>
          Set up your <em>planet.</em>
        </>
      }
      pitch="Pick the handle and name people will see when you launch."
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6" aria-labelledby="setup-title">
        <header className="flex flex-col gap-2">
          <h1 id="setup-title" className="text-[clamp(1.625rem,1.3rem+1.1vw,2rem)] leading-[1.12]">
            Your planet
          </h1>
          <p className="text-sm text-muted-foreground">One last step before the Field.</p>
        </header>

        <ErrorSummary errors={invalid.map(([id, label]) => [id, label] as const)} />

        {failure?.target === 'form' && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{failure.message}</AlertDescription>
          </Alert>
        )}

        <FieldGroup>
          <PlanetFields
            idPrefix="setup"
            handle={handle}
            displayName={displayName}
            bio={bio}
            errors={errors}
            onHandle={(value) => {
              setHandle(value)
              if (create.isError) create.reset()
            }}
            onDisplayName={setDisplayName}
            onBio={setBio}
          />
        </FieldGroup>

        <Button type="submit" size="lg" className="h-[50px] text-base" disabled={create.isPending}>
          {create.isPending && <Spinner />}
          {create.isPending ? 'Creating…' : 'Create planet'}
        </Button>
      </form>
    </AuthShell>
  )
}

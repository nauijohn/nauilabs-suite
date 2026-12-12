import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Checkbox } from '@nauilabs/ui/components/checkbox'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@nauilabs/ui/components/field'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { safeRedirect } from '#lib/safe-redirect'
import { signUp } from '#services/auth.service'
import { createProfile } from '#services/profiles.service'

import { emailError, newPasswordError, PASSWORD_HINT, signUpFailure, termsError } from '../lib/messages'
import { displayNameError, handleError } from '../lib/planet-messages'
import { AuthShell } from './AuthShell'
import { GlassInput, PasswordInput } from './GlassInput'
import { ErrorSummary } from './ErrorSummary'
import { PlanetFields } from './PlanetFields'

export function SignUpPage({ redirect }: { redirect?: string }) {
  const navigate = useNavigate()
  const register = useMutation(signUp())
  const planet = useMutation(createProfile())
  const [handle, setHandle] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [terms, setTerms] = useState(false)
  // Errors show after the first submit, then update as the user types.
  const [attempted, setAttempted] = useState(false)

  const busy = register.isPending || planet.isPending
  const failure = register.isError ? signUpFailure(register.error) : null
  const errors = {
    handle: attempted ? handleError(handle) : null,
    displayName: attempted ? displayNameError(displayName) : null,
    email: (attempted ? emailError(email) : null) ?? (failure?.target === 'email' ? failure.message : null),
    password: attempted ? newPasswordError(password) : null,
    terms: attempted ? termsError(terms) : null,
  }
  const invalid = (
    [
      ['su-handle', 'Handle', errors.handle],
      ['su-name', 'Display name', errors.displayName],
      ['su-email', 'Email', errors.email],
      ['su-password', 'Password', errors.password],
      // Base UI puts the id on its hidden <input>, so the summary links to the field wrapper.
      ['su-terms-field', 'Terms', errors.terms],
    ] as const
  ).filter(([, , error]) => error !== null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (handleError(handle) || displayNameError(displayName) || emailError(email) || newPasswordError(password) || termsError(terms)) {
      return
    }
    const name = displayName.trim()
    // Two steps, two databases: the account, then the planet. If the planet
    // step fails (say the handle was just taken), the person is already signed
    // in, so they finish on /setup with what they typed.
    register.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () =>
          planet.mutate(
            { handle, displayName: name },
            {
              onSuccess: () => navigate({ href: safeRedirect(redirect), replace: true }),
              onError: () => navigate({ to: '/setup', search: { handle, displayName: name, redirect }, replace: true }),
            },
          ),
      },
    )
  }

  return (
    <AuthShell
      title={
        <>
          Be a planet, <em>not a feed.</em>
        </>
      }
      pitch="Orbit is social you look at, not scroll through. Instead of an endless timeline, you get a picture: who’s around you, and where your thoughts have gone."
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6" aria-labelledby="sign-up-title">
        <header className="flex flex-col gap-2">
          <h1 id="sign-up-title" className="text-[clamp(1.625rem,1.3rem+1.1vw,2rem)] leading-[1.12]">
            Create your account
          </h1>
          <p className="text-sm text-muted-foreground">Free, and it takes about a minute.</p>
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
            idPrefix="su"
            handle={handle}
            displayName={displayName}
            errors={errors}
            onHandle={setHandle}
            onDisplayName={setDisplayName}
          />

          <Field data-invalid={errors.email !== null}>
            <FieldLabel htmlFor="su-email">Email</FieldLabel>
            <GlassInput
              id="su-email"
              placeholder="you@example.com"
              type="email"
              autoComplete="username email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (register.isError) register.reset()
              }}
              aria-invalid={errors.email !== null}
              aria-describedby="su-email-hint"
            />
            {errors.email ? (
              <FieldError id="su-email-hint">
                {errors.email}
                {failure?.target === 'email' && (
                  <>
                    {' '}
                    <Link to="/sign-in" search={{ redirect }} className="underline underline-offset-4">
                      Sign in
                    </Link>
                  </>
                )}
              </FieldError>
            ) : (
              <FieldDescription id="su-email-hint">Used to confirm your account. Never shown on your profile.</FieldDescription>
            )}
          </Field>

          <Field data-invalid={errors.password !== null}>
            <FieldLabel htmlFor="su-password">Password</FieldLabel>
            <PasswordInput
              id="su-password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={errors.password !== null}
              aria-describedby="su-password-hint"
            />
            {errors.password ? (
              <FieldError id="su-password-hint">{errors.password}</FieldError>
            ) : (
              <FieldDescription id="su-password-hint">{PASSWORD_HINT}</FieldDescription>
            )}
          </Field>

          <Field id="su-terms-field" orientation="horizontal" data-invalid={errors.terms !== null}>
            <Checkbox
              id="su-terms"
              className="size-5 border-glass-edge-strong bg-glass-field"
              checked={terms}
              onCheckedChange={(checked) => setTerms(checked === true)}
              aria-invalid={errors.terms !== null}
              aria-describedby={errors.terms ? 'su-terms-error' : undefined}
            />
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="su-terms" className="font-normal leading-snug">
                I agree to Orbit’s terms and privacy notice, and I’m at least 16.
              </FieldLabel>
              {errors.terms && <FieldError id="su-terms-error">{errors.terms}</FieldError>}
            </div>
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="h-[50px] w-full text-base font-bold" disabled={busy}>
          {busy && <Spinner />}
          {busy ? 'Creating your account…' : 'Create account'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Already here?{' '}
          <Link to="/sign-in" search={{ redirect }} className={buttonVariants({ variant: 'link', className: 'h-auto p-0 font-semibold text-foreground decoration-bronze hover:text-bronze' })}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

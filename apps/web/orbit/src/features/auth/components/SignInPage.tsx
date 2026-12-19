import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@nauilabs/ui/components/field'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { safeRedirect } from '#lib/safe-redirect'
import { signIn } from '#services/auth.service'

import { emailError, passwordError, signInFailure } from '../lib/messages'
import { AuthShell } from './AuthShell'
import { GlassInput, PasswordInput } from './GlassInput'
import { ErrorSummary } from './ErrorSummary'

export function SignInPage({ redirect }: { redirect?: string }) {
  const navigate = useNavigate()
  const login = useMutation(signIn())
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Errors show after the first submit, then update as the user types.
  const [attempted, setAttempted] = useState(false)

  const errors = {
    email: attempted ? emailError(email) : null,
    password: attempted ? passwordError(password) : null,
  }
  const invalid = (
    [
      ['si-email', 'Email', errors.email],
      ['si-password', 'Password', errors.password],
    ] as const
  ).filter(([, , error]) => error !== null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (emailError(email) || passwordError(password)) return
    login.mutate(
      { email, password },
      { onSuccess: () => navigate({ href: safeRedirect(redirect), replace: true }) },
    )
  }

  function edit(set: (value: string) => void) {
    return (value: string) => {
      set(value)
      // Editing withdraws the "wrong credentials" verdict.
      if (login.isError) login.reset()
    }
  }

  return (
    <AuthShell
      title={
        <>
          Your orbit <em>kept moving.</em>
        </>
      }
      pitch="Orbit is social you look at, not scroll through. See who’s circling you and how far your launches have travelled since you left."
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6" aria-labelledby="sign-in-title">
        <header className="flex flex-col gap-2">
          <h1 id="sign-in-title" className="text-[clamp(1.625rem,1.3rem+1.1vw,2rem)] leading-[1.12]">
            Sign in
          </h1>
          <p className="text-sm text-muted-foreground">Welcome back.</p>
        </header>

        <ErrorSummary errors={invalid.map(([id, label]) => [id, label] as const)} />

        {login.isError && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{signInFailure(login.error)}</AlertDescription>
          </Alert>
        )}

        <FieldGroup>
          <Field data-invalid={errors.email !== null}>
            <FieldLabel htmlFor="si-email">Email</FieldLabel>
            <GlassInput
              id="si-email"
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => edit(setEmail)(e.target.value)}
              aria-invalid={errors.email !== null}
              aria-describedby={errors.email ? 'si-email-error' : undefined}
            />
            {errors.email && <FieldError id="si-email-error">{errors.email}</FieldError>}
          </Field>

          <Field data-invalid={errors.password !== null}>
            <FieldLabel htmlFor="si-password">Password</FieldLabel>
            <PasswordInput
              id="si-password"
              placeholder="Your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => edit(setPassword)(e.target.value)}
              aria-invalid={errors.password !== null}
              aria-describedby={errors.password ? 'si-password-error' : undefined}
            />
            {errors.password && <FieldError id="si-password-error">{errors.password}</FieldError>}
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="h-[50px] w-full text-base font-bold" disabled={login.isPending}>
          {login.isPending && <Spinner />}
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          New to Orbit?{' '}
          <Link to="/sign-up" search={{ redirect }} className={buttonVariants({ variant: 'link', className: 'h-auto p-0 font-semibold text-foreground decoration-bronze hover:text-bronze' })}>
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

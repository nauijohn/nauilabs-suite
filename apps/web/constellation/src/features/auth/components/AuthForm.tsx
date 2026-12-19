import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { safeRedirect } from '#lib/safe-redirect'
import { signIn, signUp } from '#services/auth.service'

import { emailError, newPasswordError, PASSWORD_HINT, passwordError, signInFailure, signUpFailure } from '../lib/messages'
import { AuthShell } from './AuthShell'

const COPY = {
  'sign-in': {
    title: 'Sign in',
    lead: 'Welcome back. Your boards are where you left them.',
    submit: 'Sign in',
    busy: 'Signing in…',
    other: 'New to Constellation?',
    otherLink: 'Create an account',
    otherTo: '/sign-up',
  },
  'sign-up': {
    title: 'Create your account',
    lead: 'An account lets you make boards and join other people’s.',
    submit: 'Create account',
    busy: 'Creating your account…',
    other: 'Already have an account?',
    otherLink: 'Sign in',
    otherTo: '/sign-in',
  },
} as const

/**
 * Sign-in and sign-up are the same two fields with different rules and words,
 * so they are one form. Afterwards the guest goes back to where they were
 * headed (`redirect`), usually a board or an invite link.
 */
export function AuthForm({ mode, redirect }: { mode: 'sign-in' | 'sign-up'; redirect?: string }) {
  const copy = COPY[mode]
  const navigate = useNavigate()
  const login = useMutation(signIn())
  const register = useMutation(signUp())
  const request = mode === 'sign-in' ? login : register
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Errors show after the first submit, then update as the user types.
  const [attempted, setAttempted] = useState(false)

  const checkPassword = mode === 'sign-in' ? passwordError : newPasswordError
  const failure = !request.isError
    ? null
    : mode === 'sign-in'
      ? { target: 'form' as const, message: signInFailure(request.error) }
      : signUpFailure(request.error)
  const errors = {
    email: (attempted ? emailError(email) : null) ?? (failure?.target === 'email' ? failure.message : null),
    password: attempted ? checkPassword(password) : null,
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (emailError(email) || checkPassword(password)) return
    request.mutate({ email: email.trim(), password }, { onSuccess: () => navigate({ href: safeRedirect(redirect), replace: true }) })
  }

  function edit(set: (value: string) => void) {
    return (value: string) => {
      set(value)
      // Editing withdraws the server's verdict on what was sent before.
      if (request.isError) request.reset()
    }
  }

  return (
    <AuthShell>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6" aria-labelledby="auth-title">
        <header className="flex flex-col gap-2">
          <h1 id="auth-title" className="text-3xl">
            {copy.title}
          </h1>
          <p className="text-sm text-muted-foreground">{copy.lead}</p>
        </header>

        {failure?.target === 'form' && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{failure.message}</AlertDescription>
          </Alert>
        )}

        <FieldGroup>
          <Field data-invalid={errors.email !== null}>
            <FieldLabel htmlFor="auth-email">Email</FieldLabel>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              className="h-11"
              value={email}
              onChange={(e) => edit(setEmail)(e.target.value)}
              aria-invalid={errors.email !== null}
              aria-describedby={errors.email ? 'auth-email-error' : undefined}
            />
            {errors.email && <FieldError id="auth-email-error">{errors.email}</FieldError>}
          </Field>

          <Field data-invalid={errors.password !== null}>
            <FieldLabel htmlFor="auth-password">Password</FieldLabel>
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              className="h-11"
              value={password}
              onChange={(e) => edit(setPassword)(e.target.value)}
              aria-invalid={errors.password !== null}
              aria-describedby={errors.password ? 'auth-password-error' : mode === 'sign-up' ? 'auth-password-hint' : undefined}
            />
            {mode === 'sign-up' && !errors.password && <FieldDescription id="auth-password-hint">{PASSWORD_HINT}</FieldDescription>}
            {errors.password && <FieldError id="auth-password-error">{errors.password}</FieldError>}
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={request.isPending}>
          {request.isPending && <Spinner />}
          {request.isPending ? copy.busy : copy.submit}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {copy.other}{' '}
          <Link to={copy.otherTo} search={{ redirect }} className={buttonVariants({ variant: 'link', className: 'h-auto p-0' })}>
            {copy.otherLink}
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

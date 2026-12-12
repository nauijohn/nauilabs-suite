import { Field, FieldDescription, FieldError, FieldLabel } from '@nauilabs/ui/components/field'
import { Textarea } from '@nauilabs/ui/components/textarea'

import { GlassInput, HandleInput } from './GlassInput'

export interface PlanetFieldErrors {
  readonly handle: string | null
  readonly displayName: string | null
  readonly bio?: string | null
}

/**
 * The fields that make a planet: @handle and display name, plus an optional
 * bio on the set-up page. Shared by sign-up and /setup. `idPrefix` keeps ids
 * unique per form so the error summary can link to each field.
 */
export function PlanetFields({
  idPrefix,
  handle,
  displayName,
  bio,
  errors,
  onHandle,
  onDisplayName,
  onBio,
}: {
  idPrefix: string
  handle: string
  displayName: string
  bio?: string
  errors: PlanetFieldErrors
  onHandle: (value: string) => void
  onDisplayName: (value: string) => void
  onBio?: (value: string) => void
}) {
  return (
    <>
      <Field data-invalid={errors.handle !== null}>
        <FieldLabel htmlFor={`${idPrefix}-handle`}>Handle</FieldLabel>
        <HandleInput
          id={`${idPrefix}-handle`}
          placeholder="imani"
          autoComplete="nickname"
          value={handle}
          onChange={(e) => onHandle(e.target.value)}
          aria-invalid={errors.handle !== null}
          aria-describedby={`${idPrefix}-handle-hint`}
        />
        {errors.handle ? (
          <FieldError id={`${idPrefix}-handle-hint`}>{errors.handle}</FieldError>
        ) : (
          <FieldDescription id={`${idPrefix}-handle-hint`}>3–20 letters, numbers or underscores.</FieldDescription>
        )}
      </Field>

      <Field data-invalid={errors.displayName !== null}>
        <FieldLabel htmlFor={`${idPrefix}-name`}>Display name</FieldLabel>
        <GlassInput
          id={`${idPrefix}-name`}
          placeholder="Imani Okafor"
          autoComplete="name"
          value={displayName}
          onChange={(e) => onDisplayName(e.target.value)}
          aria-invalid={errors.displayName !== null}
          aria-describedby={`${idPrefix}-name-hint`}
        />
        {errors.displayName ? (
          <FieldError id={`${idPrefix}-name-hint`}>{errors.displayName}</FieldError>
        ) : (
          <FieldDescription id={`${idPrefix}-name-hint`}>Shown on your launches.</FieldDescription>
        )}
      </Field>

      {onBio && (
        <Field data-invalid={(errors.bio ?? null) !== null}>
          <FieldLabel htmlFor={`${idPrefix}-bio`}>Bio (optional)</FieldLabel>
          <Textarea
            id={`${idPrefix}-bio`}
            rows={3}
            placeholder="What your planet is about"
            className="rounded-md border-glass-edge bg-glass-field px-3 py-2.5 text-base hover:border-glass-edge-strong md:text-base dark:bg-glass-field"
            value={bio ?? ''}
            onChange={(e) => onBio(e.target.value)}
            aria-invalid={(errors.bio ?? null) !== null}
            aria-describedby={`${idPrefix}-bio-hint`}
          />
          {errors.bio ? (
            <FieldError id={`${idPrefix}-bio-hint`}>{errors.bio}</FieldError>
          ) : (
            <FieldDescription id={`${idPrefix}-bio-hint`}>Up to 160 characters.</FieldDescription>
          )}
        </Field>
      )}
    </>
  )
}

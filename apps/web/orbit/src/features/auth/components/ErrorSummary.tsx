import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { CircleAlertIcon } from 'lucide-react'

const COUNT = ['', 'One thing', 'Two things', 'Three things', 'Four things']

/** Shown when more than one field needs fixing, so nobody has to hunt for them. */
export function ErrorSummary({ errors }: { errors: ReadonlyArray<readonly [id: string, label: string]> }) {
  if (errors.length < 2) return null
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{COUNT[errors.length] ?? `${errors.length} things`} need fixing</AlertTitle>
      <AlertDescription>
        <ul className="flex flex-col gap-0.5">
          {errors.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="underline underline-offset-4">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

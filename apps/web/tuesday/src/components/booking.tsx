import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '@nauilabs/ui/components/button';
import { Field, FieldError, FieldLabel } from '@nauilabs/ui/components/field';
import { Input } from '@nauilabs/ui/components/input';
import { REFERENCE_PREFIX } from '#lib/brand';
import { formatMovingDate, localTomorrow } from '#lib/local-date';
import type { Quote } from '#lib/quote';
import { money } from './quote-panel';

const fields = [
  { id: 'date', label: 'Moving date', type: 'date', autoComplete: 'off' },
  { id: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { id: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
] as const;

type Errors = Partial<Record<(typeof fields)[number]['id'], string>>;
type Confirmation = {
  reference: string;
  date: string;
  truck: string;
  total: number;
};

export function Booking({
  quote,
  pieces,
  section,
}: {
  quote: Quote | null;
  pieces: number;
  section: Ref<HTMLElement>;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const summary = useRef<HTMLHeadingElement>(null);
  const [tomorrow, setTomorrow] = useState(() => localTomorrow(new Date()));

  useLayoutEffect(() => {
    if (confirmation) summary.current?.focus();
  }, [confirmation]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const movingDate = form.elements.namedItem('date') as HTMLInputElement;
    const date = movingDate.value;
    const email = form.elements.namedItem('email') as HTMLInputElement;
    const next: Errors = {};
    const earliest = localTomorrow(new Date());
    setTomorrow(earliest);
    if (!date || movingDate.valueAsNumber < Date.parse(earliest))
      next.date = 'Choose a moving date from tomorrow onwards.';
    if (!String(data.get('name') ?? '').trim())
      next.name = 'Enter your full name.';
    if (!email.value || !email.validity.valid)
      next.email = 'Enter a valid email address.';
    setErrors(next);
    const first = fields.find(({ id }) => next[id]);
    if (first) {
      (form.elements.namedItem(first.id) as HTMLInputElement).focus();
      return;
    }
    const suffix = Math.floor(Math.random() * 36 ** 6)
      .toString(36)
      .padStart(6, '0')
      .toUpperCase();
    setConfirmation({
      reference: `${REFERENCE_PREFIX}-${suffix}`,
      date,
      truck: quote.truck.label,
      total: quote.total,
    });
  }

  return (
    <section
      id="booking"
      ref={section}
      tabIndex={-1}
      aria-labelledby="booking-title"
      className="grid gap-6 border border-truck bg-truck p-4 text-cargo sm:p-7 md:grid-cols-2 lg:gap-12 lg:p-10"
    >
      <div className="flex flex-col items-start gap-3 sm:gap-4">
        <h2
          id="booking-title"
          className="text-[clamp(1.8rem,4.4vw,4rem)] leading-none uppercase"
        >
          Book your move
        </h2>
        <p className="max-w-xs text-sm leading-relaxed text-cargo sm:text-base">
          Try booking your move in this demo. Your details stay on this page.
        </p>
        {quote && !confirmation && (
          <dl className="mt-2 grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-t border-cargo/55 pt-3 text-sm">
            <dt>Truck</dt>
            <dd className="text-right font-bold">{quote.truck.label}</dd>
            <dt>Load</dt>
            <dd className="text-right font-bold">
              {pieces} {pieces === 1 ? 'piece' : 'pieces'}
            </dd>
            <dt>Estimated total</dt>
            <dd className="text-right font-bold tabular-nums">
              {money(quote.total)}
            </dd>
          </dl>
        )}
        {!quote && !confirmation && (
          <p className="mt-2 font-bold">Add something to the truck first</p>
        )}
      </div>

      {confirmation ? (
        <div className="border border-cargo bg-card p-5 text-foreground sm:p-6">
          <Check className="mb-3 size-6 text-truck" aria-hidden="true" />
          <h3 ref={summary} tabIndex={-1} className="text-xl leading-tight">
            Demo booking confirmed
          </h3>
          <p className="mt-2 text-sm font-extrabold tracking-widest">
            {confirmation.reference}
          </p>
          <dl className="my-4 grid grid-cols-[auto_1fr] gap-2 border-y border-dashed border-input py-3 text-sm">
            <dt>Moving date</dt>
            <dd className="text-right font-bold">
              <time dateTime={confirmation.date}>
                {formatMovingDate(confirmation.date)}
              </time>
            </dd>
            <dt>Truck</dt>
            <dd className="text-right font-bold">{confirmation.truck}</dd>
            <dt>Total</dt>
            <dd className="text-right font-bold">
              {money(confirmation.total)}
            </dd>
          </dl>
          <p className="text-sm font-semibold">
            This is a demo. Nothing was sent or charged.
          </p>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={submit}
          className="grid min-w-0 gap-3 border border-cargo bg-card p-4 text-foreground sm:p-6"
        >
          {fields.map(({ id, label, type, autoComplete }) => (
            <Field
              key={id}
              data-invalid={Boolean(errors[id])}
              className="min-w-0 gap-1"
            >
              <FieldLabel htmlFor={`booking-${id}`} className="font-bold">
                {label}
              </FieldLabel>
              <Input
                id={`booking-${id}`}
                className="h-10 min-w-0 text-base"
                name={id}
                type={type}
                autoComplete={autoComplete}
                min={type === 'date' ? tomorrow : undefined}
                onFocus={
                  type === 'date'
                    ? () => setTomorrow(localTomorrow(new Date()))
                    : undefined
                }
                aria-invalid={errors[id] ? true : undefined}
                aria-describedby={
                  errors[id] ? `booking-${id}-error` : undefined
                }
                required
                onChange={() => {
                  if (errors[id])
                    setErrors((previous) => ({ ...previous, [id]: undefined }));
                }}
              />
              {errors[id] && (
                <FieldError id={`booking-${id}-error`}>{errors[id]}</FieldError>
              )}
            </Field>
          ))}
          <Button
            type="submit"
            disabled={!quote}
            className="mt-1 h-11 justify-between px-3 font-extrabold"
          >
            Confirm demo booking <ArrowUpRight />
          </Button>
        </form>
      )}
    </section>
  );
}

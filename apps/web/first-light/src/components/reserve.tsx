import { useState } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { Input } from '@nauilabs/ui/components/input';
import { Label } from '@nauilabs/ui/components/label';
import { HOODS, type HoodId } from '#lib/hoods';

export function Reserve({ hood }: { hood: HoodId }) {
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [reserved, setReserved] = useState(false);
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const next = {
      name: name ? undefined : 'Enter your name.',
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? undefined
        : 'Enter a valid email address.',
    };
    setErrors(next);
    if (next.name || next.email) {
      document
        .getElementById(next.name ? 'reserve-name' : 'reserve-email')
        ?.focus();
      return;
    }
    setReserved(true);
  };
  return (
    <section
      aria-labelledby="reserve-title"
      className="bg-paper px-5 py-24 sm:px-12"
    >
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2 md:gap-20">
        <div>
          <h2 id="reserve-title" className="text-6xl">
            First Light
          </h2>
          <p className="mt-5 text-4xl">$1,480</p>
          <p className="mt-5 text-lg font-semibold">
            {HOODS[hood].name} glass hood
          </p>
          <p className="mt-3 max-w-md leading-relaxed text-muted-coffee">
            49 cm wide, 46 cm deep, 71 cm tall with the lever up.
          </p>
        </div>
        <form noValidate onSubmit={submit} className="max-w-md">
          <div>
            <Label htmlFor="reserve-name">Name</Label>
            <Input
              id="reserve-name"
              name="name"
              autoComplete="name"
              className="mt-2 min-h-12 rounded-md"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <p
                id="name-error"
                className="mt-2 text-sm font-semibold text-action"
              >
                {errors.name}
              </p>
            )}
          </div>
          <div className="mt-5">
            <Label htmlFor="reserve-email">Email</Label>
            <Input
              id="reserve-email"
              name="email"
              type="email"
              autoComplete="email"
              className="mt-2 min-h-12 rounded-md"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && (
              <p
                id="email-error"
                className="mt-2 text-sm font-semibold text-action"
              >
                {errors.email}
              </p>
            )}
          </div>
          <p className="mt-6 text-sm leading-relaxed text-muted-coffee">
            This is a portfolio demo. Nothing is sold, sent or saved.
          </p>
          <Button type="submit" className="mt-5 min-h-12 w-full">
            Reserve a demo machine
          </Button>
          <output aria-live="polite" className="mt-5 block font-semibold">
            {reserved
              ? 'Reserved, in a pretend sort of way. Nothing was sent.'
              : ''}
          </output>
        </form>
      </div>
    </section>
  );
}

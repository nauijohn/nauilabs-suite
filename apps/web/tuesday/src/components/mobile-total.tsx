import { useEffect, useState, type RefObject } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Quote } from '#lib/quote';
import { money } from './quote-panel';

export function MobileTotal({
  quote,
  booking,
}: {
  quote: Quote | null;
  booking: RefObject<HTMLElement | null>;
}) {
  const [beforeBooking, setBeforeBooking] = useState(true);

  useEffect(() => {
    const section = booking.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      setBeforeBooking(
        !entry.isIntersecting && entry.boundingClientRect.top > 0,
      );
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [booking]);

  if (!quote || !beforeBooking) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 border-t border-cargo/45 bg-truck px-4 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] text-cargo lg:hidden [body:has(main_:focus-visible)_&]:hidden">
      <p className="text-xs font-bold">
        Your estimate{' '}
        <span className="ml-2 font-display text-xl">{money(quote.total)}</span>
      </p>
      <a
        href="#booking"
        className="flex min-h-8 items-center gap-2 bg-primary px-2.5 text-sm font-extrabold text-primary-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-cargo"
      >
        Book <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </div>
  );
}

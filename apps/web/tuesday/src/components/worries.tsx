import { Clock3, ReceiptText, ShieldCheck } from 'lucide-react';

const worries = [
  {
    Icon: ShieldCheck,
    question: 'What if something breaks?',
    answer: "We photograph every piece before it’s wrapped. If we damage it, we repair it or pay to replace it.",
  },
  {
    Icon: Clock3,
    question: 'What if you’re late?',
    answer: 'You get a one-hour arrival window. Miss it by more than 30 minutes and the first hour is free.',
  },
  {
    Icon: ReceiptText,
    question: 'Will the price change?',
    answer: "If the load stays the same, so does the price. What you packed above is what you pay.",
  },
];

export function Worries() {
  return (
    <section aria-labelledby="worries-title" className="py-8 sm:py-10 lg:py-13">
      <h2 id="worries-title" className="mb-6 text-3xl leading-none uppercase sm:mb-8 sm:text-4xl">The worries</h2>
      <div className="grid gap-5 sm:grid-cols-3 sm:gap-6">
        {worries.map(({ Icon, question, answer }) => (
          <article key={question} className="border-t border-input pt-4">
            <Icon className="mb-3 size-6 text-truck" aria-hidden="true" />
            <h3 className="mb-1 font-sans text-lg font-extrabold tracking-normal">{question}</h3>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">{answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

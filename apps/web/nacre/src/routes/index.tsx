import { createFileRoute } from '@tanstack/react-router';
import { NacrePage } from '#components/nacre-page';

export const Route = createFileRoute('/')({
  component: NacrePage,
});

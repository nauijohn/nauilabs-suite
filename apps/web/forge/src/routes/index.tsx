import { createFileRoute } from '@tanstack/react-router';
import { ForgePage } from '#components/forge-page';

export const Route = createFileRoute('/')({
  component: ForgePage,
});

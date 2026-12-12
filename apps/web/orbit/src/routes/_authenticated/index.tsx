import { createFileRoute } from '@tanstack/react-router'

import { FieldPage } from '#features/field/components/FieldPage'

export const Route = createFileRoute('/_authenticated/')({
  component: FieldPage,
})

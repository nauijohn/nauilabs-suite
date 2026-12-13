import { Badge } from '@nauilabs/ui/components/badge'
import { SparklesIcon } from 'lucide-react'

import { skyWords } from '../lib/sky'

/** How dark the sky is, as a class and in words. */
export function SkyBadge({ bortle, className }: { bortle: number; className?: string }) {
  return (
    <Badge variant="outline" className={className} title={skyWords(bortle).detail}>
      <SparklesIcon className="text-lamp" />
      Bortle {bortle} · {skyWords(bortle).name}
    </Badge>
  )
}

import { Textarea } from '@nauilabs/ui/components/textarea'
import { cn } from '@nauilabs/ui/lib/utils'
import type { ComponentProps } from 'react'

/** Both layers share one grid cell and must wrap text identically. */
const CELL = 'col-start-1 row-start-1 max-h-60 w-full min-w-0 whitespace-pre-wrap wrap-anywhere'

/**
 * A text box as tall as its text: it grows a line at a time to about ten
 * lines, then scrolls. It can't be dragged to a new size.
 *
 * A hidden copy of the text shares a grid cell with the text box and gives
 * the cell its height; the text box stretches to fill it. That works in
 * every browser, with no script and no inline style. `className` goes to
 * both layers, so put the type size, padding and minimum height there.
 */
export function GrowingTextarea({
  className,
  value,
  placeholder,
  ...props
}: Omit<ComponentProps<typeof Textarea>, 'value' | 'rows'> & { value: string }) {
  return (
    <div className="grid min-w-0">
      <div
        data-grow-copy
        aria-hidden="true"
        className={cn(CELL, 'invisible overflow-hidden border border-transparent px-2.5 py-2 text-base md:text-sm', className)}
      >
        {/* The trailing space gives a last empty line its height. */}
        {`${value || placeholder || ''} `}
      </div>
      <Textarea
        rows={1}
        value={value}
        placeholder={placeholder}
        className={cn(CELL, 'field-sizing-fixed min-h-0 resize-none overflow-y-auto', className)}
        {...props}
      />
    </div>
  )
}

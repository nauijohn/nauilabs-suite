import { Input } from '@nauilabs/ui/components/input'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@nauilabs/ui/components/input-group'
import { cn } from '@nauilabs/ui/lib/utils'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { type ComponentProps, useState } from 'react'

/** The second glass layer: fields sit a shade brighter than the card. */
const glassField =
  'h-[46px] rounded-md border-glass-edge bg-glass-field px-3 text-base hover:border-glass-edge-strong md:text-base dark:bg-glass-field'

/** A shadcn Input dressed for the glass card. */
export function GlassInput({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn(glassField, className)} {...props} />
}

/** Password field with a show/hide toggle that keeps focus in the field. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<typeof InputGroupInput>, 'type'>) {
  const [visible, setVisible] = useState(false)
  return (
    <InputGroup className={cn(glassField, 'px-0', className)}>
      <InputGroupInput type={visible ? 'text' : 'password'} className="h-full px-3 text-base md:text-base" {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="size-10 text-muted-foreground hover:bg-glass-hover hover:text-foreground"
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

/** Handle field: a fixed "@" in front, input lowercased as it's typed. */
export function HandleInput({ className, onChange, ...props }: Omit<ComponentProps<typeof InputGroupInput>, 'type'>) {
  return (
    <InputGroup className={cn(glassField, 'px-0', className)}>
      <InputGroupAddon align="inline-start" className="pl-3 text-muted-foreground">
        @
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="h-full pl-1 text-base md:text-base"
        onChange={(e) => {
          e.target.value = e.target.value.toLowerCase()
          onChange?.(e)
        }}
        {...props}
      />
    </InputGroup>
  )
}

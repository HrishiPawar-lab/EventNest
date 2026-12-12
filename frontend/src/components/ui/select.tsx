import * as SelectPrimitive from '@radix-ui/react-select'
import { forwardRef, type FocusEventHandler } from 'react'
import { LuCheck, LuChevronDown, LuChevronUp } from 'react-icons/lu'
import { cn } from '../../lib/utils'

const EMPTY_VALUE = '__eventnest_empty_option__'

export type SelectOption = { value: string; label: string }

type SelectProps = {
  value: string
  onValueChange: (value: string) => void
  options: readonly SelectOption[]
  label: string
  id?: string
  placeholder?: string
  className?: string
  disabled?: boolean
  invalid?: boolean
  onBlur?: FocusEventHandler<HTMLButtonElement>
}

const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  { value, onValueChange, options, label, id, placeholder, className, disabled, invalid, onBlur },
  ref,
) {
  const internalValue = value === '' ? EMPTY_VALUE : value

  return (
    <SelectPrimitive.Root
      value={internalValue}
      onValueChange={(next) => onValueChange(next === EMPTY_VALUE ? '' : next)}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        onBlur={onBlur}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-stone-300 bg-surface px-3 text-left text-sm text-ink outline-none transition-colors hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-brand data-[state=open]:border-brand/60 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-stone-400">
          <LuChevronDown aria-hidden="true" className="size-4" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] max-w-[min(90vw,28rem)] overflow-hidden rounded-xl border border-stone-200 bg-[#171b21] text-ink shadow-2xl"
        >
          <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center text-stone-400">
            <LuChevronUp aria-hidden="true" className="size-4" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value === '' ? EMPTY_VALUE : option.value}
                className="relative flex cursor-pointer select-none items-center rounded-lg py-2 pl-3 pr-8 text-sm leading-5 outline-none data-[highlighted]:bg-stone-100 data-[highlighted]:text-brand data-[state=checked]:text-brand"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-3 inline-flex items-center text-brand">
                  <LuCheck aria-hidden="true" className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center text-stone-400">
            <LuChevronDown aria-hidden="true" className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
})

export { Select }

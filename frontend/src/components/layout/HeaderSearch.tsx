import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { type SearchValues } from '../../features/events/searchSchema'

export function HeaderSearch() {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const { register, handleSubmit, reset } = useForm<SearchValues>({
    defaultValues: { query: '' },
  })
  const queryField = register('query', { maxLength: 100 })

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function close(restoreFocus = false) {
    setOpen(false)
    reset({ query: '' })
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus())
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      close(true)
    }
  }

  const submit = handleSubmit(({ query }) => {
    const value = query.trim()
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search')
    close()
  })

  return (
    <div
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`relative hidden h-10 shrink-0 overflow-hidden rounded-full border bg-white/5 text-sm transition-[width,background-color,border-color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none xl:block ${open ? 'w-[270px] border-brand/50 bg-[#171d22]' : 'w-[145px] border-white/15 hover:border-brand/50'}`}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="header-search-form"
        disabled={open}
        onClick={() => setOpen(true)}
        className={`absolute inset-0 w-full text-center text-stone-500 transition-opacity duration-150 motion-reduce:transition-none ${open ? 'pointer-events-none opacity-0' : 'opacity-100 hover:text-ink'}`}
      >
        Search events
      </button>
      <form
        id="header-search-form"
        role="search"
        aria-hidden={!open}
        onSubmit={submit}
        className={`absolute inset-0 flex items-center gap-2 px-3 transition-opacity duration-200 motion-reduce:transition-none ${open ? 'opacity-100 delay-100' : 'invisible pointer-events-none opacity-0'}`}
      >
        <input
          {...queryField}
          ref={(element) => {
            queryField.ref(element)
            inputRef.current = element
          }}
          disabled={!open}
          aria-label="Search events"
          placeholder="Search events"
          maxLength={100}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-stone-400"
        />
        <button type="submit" disabled={!open} className="font-semibold text-brand">
          Go
        </button>
        <button
          type="button"
          disabled={!open}
          onClick={() => close(true)}
          className="text-stone-500 hover:text-ink"
        >
          Close
        </button>
      </form>
    </div>
  )
}

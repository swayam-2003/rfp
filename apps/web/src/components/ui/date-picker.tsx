import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

function parseDateValue(v: string | null | undefined): Date | undefined {
  if (!v) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [yr, mo, dy] = v.split('-').map(Number)
    return new Date(yr!, mo! - 1, dy!)
  }
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : d
}

function toDateString(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export type DatePickerProps = {
  id?: string
  label?: string
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function DatePicker({
  id,
  label,
  value = '',
  onChange,
  placeholder = 'Pick a date',
  disabled,
  className,
}: DatePickerProps) {
  const [date, setDate] = useState<Date | undefined>(() => parseDateValue(value))
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setDate(parseDateValue(value))
  }, [value])

  return (
    <div className={cn('space-y-2', className)}>
      {label ? (
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
      ) : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              'h-10 w-full justify-start rounded-md border-input px-3 text-left font-medium',
              !date && 'text-muted-foreground',
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-70" aria-hidden />
            {date ? format(date, 'MMM d, yyyy') : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto border-border p-0 shadow-lg"
          align="start"
          side="bottom"
          sideOffset={8}
          collisionPadding={16}
          avoidCollisions
        >
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              setDate(d)
              onChange?.(d ? toDateString(d) : '')
              setOpen(false)
            }}
            initialFocus
          />
          {date ? (
            <div className="border-t border-border px-3 py-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDate(undefined)
                  onChange?.('')
                  setOpen(false)
                }}
              >
                Clear date
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  )
}
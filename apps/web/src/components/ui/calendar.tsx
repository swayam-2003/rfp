import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker, getDefaultClassNames, type DayPickerProps } from 'react-day-picker'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type CalendarProps = DayPickerProps

export function Calendar({ className, showOutsideDays = true, ...props }: CalendarProps) {
  const defaults = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('rdp-studio p-3', className)}
      classNames={{
        ...defaults,
        root: cn('rdp-root', defaults.root),
        months: cn('flex flex-col', defaults.months),
        month: cn('space-y-4', defaults.month),
        month_caption: cn(
          'relative flex h-10 items-center justify-center px-10',
          defaults.month_caption,
        ),
        caption_label: cn('text-sm font-semibold', defaults.caption_label),
        nav: cn(
          'absolute inset-x-0 top-0 flex items-center justify-between',
          defaults.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'size-8 shrink-0',
          defaults.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'size-8 shrink-0',
          defaults.button_next,
        ),
        month_grid: cn('w-full border-collapse', defaults.month_grid),
        weekdays: cn(defaults.weekdays),
        weekday: cn(
          'pb-2 text-center text-[length:var(--font-size-micro)] font-medium text-muted-foreground',
          defaults.weekday,
        ),
        week: cn(defaults.week),
        day: cn('p-0 text-center align-middle', defaults.day),
        day_button: cn(
          buttonVariants({ variant: 'ghost' }),
          'mx-auto size-9 p-0 font-normal aria-selected:opacity-100',
          defaults.day_button,
        ),
        selected:
          'rounded-md bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
        today: 'rounded-md bg-muted text-foreground',
        outside: 'text-muted-foreground opacity-40 aria-selected:bg-muted/50',
        disabled: 'text-muted-foreground opacity-40',
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft className="size-4" aria-hidden />
          ) : (
            <ChevronRight className="size-4" aria-hidden />
          ),
      }}
      {...props}
    />
  )
}
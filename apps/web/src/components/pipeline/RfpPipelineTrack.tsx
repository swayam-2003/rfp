import { Check } from 'lucide-react'
import {
  labelForStage,
  mainStageIndex,
  PIPELINE_MAIN_STAGES,
} from '@/lib/pipeline-stages'
import { cn } from '@/lib/utils'

type RfpPipelineTrackProps = {
  stage: string
  className?: string
}

export function RfpPipelineTrack({ stage, className }: RfpPipelineTrackProps) {
  const activeIndex = mainStageIndex(stage)
  const isTerminal = stage === 'WON' || stage === 'LOST' || stage === 'NO_GO'

  return (
    <div className={cn('w-full', className)}>
      <div className="overflow-x-auto pb-1">
        <ol
          className="flex min-w-[36rem] items-start gap-0 px-1"
          aria-label="RFP pipeline progress"
        >
          {PIPELINE_MAIN_STAGES.map((step, index) => {
            const completed = !isTerminal && index < activeIndex
            const current =
              step === stage ||
              (stage === 'NO_GO' && step === 'GO_NO_GO') ||
              ((stage === 'WON' || stage === 'LOST') && step === 'SUBMITTED')
            const upcoming = !completed && !current

            return (
              <li key={step} className="flex min-w-0 flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  {index > 0 ? (
                    <span
                      className={cn(
                        'h-0.5 min-w-[0.35rem] flex-1 rounded-full',
                        completed || current ? 'bg-primary/60' : 'bg-border',
                      )}
                      aria-hidden
                    />
                  ) : (
                    <span className="min-w-[0.35rem] flex-1" aria-hidden />
                  )}
                  <span
                    className={cn(
                      'relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
                      current &&
                        (stage === 'NO_GO'
                          ? 'border-destructive bg-destructive text-destructive-foreground'
                          : 'border-primary bg-primary text-primary-foreground'),
                      completed && 'border-primary bg-primary/15 text-primary',
                      upcoming && 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    {completed ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
                    ) : (
                      index + 1
                    )}
                  </span>
                  {index < PIPELINE_MAIN_STAGES.length - 1 ? (
                    <span
                      className={cn(
                        'h-0.5 min-w-[0.35rem] flex-1 rounded-full',
                        completed ? 'bg-primary/60' : 'bg-border',
                      )}
                      aria-hidden
                    />
                  ) : (
                    <span className="min-w-[0.35rem] flex-1" aria-hidden />
                  )}
                </div>
                <p
                  className={cn(
                    'mt-2 max-w-[5.5rem] text-center text-[length:var(--font-size-micro)] font-semibold leading-tight sm:text-xs',
                    current ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {labelForStage(step)}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
      {isTerminal ? (
        <p
          className={cn(
            'mt-3 text-center text-xs font-semibold',
            stage === 'WON' && 'text-emerald-600',
            stage === 'LOST' && 'text-muted-foreground',
            stage === 'NO_GO' && 'text-destructive',
          )}
        >
          Outcome: {labelForStage(stage)}
        </p>
      ) : null}
    </div>
  )
}
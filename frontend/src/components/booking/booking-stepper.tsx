/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import {
  Building2,
  UserRound,
  CalendarDays,
  Clock,
  CheckCircle2,
  CreditCard,
  Check,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBookingStore } from '@/stores/booking-store'

const steps = [
  { number: 1, label: 'Department', icon: Building2 },
  { number: 2, label: 'Doctor', icon: UserRound },
  { number: 3, label: 'Date', icon: CalendarDays },
  { number: 4, label: 'Time', icon: Clock },
  { number: 5, label: 'Confirm', icon: CheckCircle2 },
  { number: 6, label: 'Payment', icon: CreditCard },
]

export function BookingStepper() {
  const { step, setStep } = useBookingStore()

  const handleStepClick = (targetStep: number) => {
    // Only allow navigating back to completed steps, but not from payment step
    // (appointment is already created at that point)
    if (targetStep < step && step < 6) {
      setStep(targetStep)
    }
  }

  return (
    <nav className="mb-8">
      <ol className="flex items-center justify-between">
        {steps.map((s, index) => {
          const Icon = s.icon
          const isCompleted = step > s.number
          const isCurrent = step === s.number
          const isClickable = s.number < step

          return (
            <li
              key={s.number}
              className="flex flex-1 items-center"
            >
              <div className="flex w-full flex-col items-center gap-1.5">
                <div className="flex w-full items-center">
                  {/* Connector line before */}
                  {index > 0 && (
                    <div
                      className={cn(
                        'h-0.5 flex-1 transition-colors',
                        step > s.number || isCurrent
                          ? 'bg-teal-500'
                          : 'bg-muted'
                      )}
                    />
                  )}

                  {/* Step circle */}
                  <button
                    type="button"
                    onClick={() => handleStepClick(s.number)}
                    disabled={!isClickable}
                    className={cn(
                      'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all',
                      isCompleted &&
                        'cursor-pointer border-teal-500 bg-teal-500 text-white hover:bg-teal-600',
                      isCurrent &&
                        'border-teal-500 bg-teal-50 text-teal-600 dark:bg-teal-950',
                      !isCompleted &&
                        !isCurrent &&
                        'border-muted bg-muted/50 text-muted-foreground',
                      isClickable && 'cursor-pointer'
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </button>

                  {/* Connector line after */}
                  {index < steps.length - 1 && (
                    <div
                      className={cn(
                        'h-0.5 flex-1 transition-colors',
                        step > s.number ? 'bg-teal-500' : 'bg-muted'
                      )}
                    />
                  )}
                </div>

                {/* Label - hidden on mobile, shown on desktop */}
                <span
                  className={cn(
                    'hidden text-xs font-medium sm:block',
                    isCurrent && 'text-teal-600 dark:text-teal-400',
                    isCompleted && 'text-teal-600 dark:text-teal-400',
                    !isCurrent &&
                      !isCompleted &&
                      'text-muted-foreground'
                  )}
                >
                  {s.label}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

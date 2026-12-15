/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { ArrowLeft, Star, BriefcaseMedical } from 'lucide-react'
import { addDays, startOfToday } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { useBookingStore } from '@/stores/booking-store'

export function SelectDate() {
  const { doctor, date, setDate, setStep } = useBookingStore()
  const today = startOfToday()
  const maxDate = addDays(today, 30)

  const handleDateSelect = (selected: Date | undefined) => {
    if (selected) {
      setDate(selected)
      setStep(4)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep(2)}
          className="mt-0.5 shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Pick a Date
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select your preferred appointment date.
          </p>
        </div>
      </div>

      {/* Doctor summary card */}
      {doctor && (
        <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300">
            <span className="text-sm font-semibold">
              {doctor.full_name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground">
              {doctor.title} {doctor.full_name}
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <BriefcaseMedical className="h-3 w-3" />
                {doctor.specialization}
              </span>
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {(doctor.rating ?? 0).toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Calendar */}
      <div className="flex justify-center">
        <Calendar
          mode="single"
          selected={date || undefined}
          onSelect={handleDateSelect}
          disabled={[
            { before: today },
            { after: maxDate },
          ]}
          className="rounded-xl border p-4"
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        You can book up to 30 days in advance.
      </p>
    </div>
  )
}

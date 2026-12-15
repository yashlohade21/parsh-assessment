/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useBookingStore } from '@/stores/booking-store'
import { TimeSlot } from '@/types'
import api from '@/lib/api'
import { cn } from '@/lib/utils'

function formatTime(time: string): string {
  // time is "HH:mm" or "HH:mm:ss"
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const h = hours % 12 || 12
  return `${h}:${String(minutes).padStart(2, '0')} ${period}`
}

export function SelectTime() {
  const { doctor, date, timeSlot: selectedSlot, setTimeSlot, setStep } =
    useBookingStore()
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!doctor || !date) return

    const fetchSlots = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const dateStr = format(date, 'yyyy-MM-dd')
        const { data } = await api.get(`/doctors/${doctor.id}/slots`, {
          params: { date: dateStr },
        })
        setSlots(data.slots)
      } catch {
        setError('Failed to load available slots. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchSlots()
  }, [doctor, date])

  const handleSelect = (slot: TimeSlot) => {
    if (!slot.is_available) return
    setTimeSlot(slot)
    setStep(5)
  }

  const availableSlots = slots.filter((s) => s.is_available)
  const unavailableSlots = slots.filter((s) => !s.is_available)

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setStep(3)}
            className="mt-0.5 shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Select a Time Slot
            </h2>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-destructive">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 text-sm text-teal-600 underline hover:text-teal-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep(3)}
          className="mt-0.5 shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Select a Time Slot
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Available times for{' '}
            <span className="font-medium text-teal-600">
              {date ? format(date, 'EEEE, MMMM d, yyyy') : ''}
            </span>
          </p>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      )}

      {/* No slots */}
      {!isLoading && slots.length === 0 && (
        <div className="flex flex-col items-center py-12 text-center">
          <Clock className="mb-3 h-12 w-12 text-muted-foreground/50" />
          <p className="font-medium text-muted-foreground">
            No available slots for this date
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try selecting a different date.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => setStep(3)}
          >
            Pick another date
          </Button>
        </div>
      )}

      {/* Slot grid */}
      {!isLoading && slots.length > 0 && (
        <>
          {availableSlots.length > 0 && (
            <div>
              <p className="mb-3 text-sm font-medium text-muted-foreground">
                Available ({availableSlots.length})
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {availableSlots.map((slot) => (
                  <button
                    key={`${slot.start_time}-${slot.end_time}`}
                    onClick={() => handleSelect(slot)}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-medium transition-all hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950 dark:hover:text-teal-300',
                      selectedSlot?.start_time === slot.start_time &&
                        selectedSlot?.end_time === slot.end_time
                        ? 'border-teal-500 bg-teal-500 text-white hover:bg-teal-600 hover:text-white dark:hover:bg-teal-600'
                        : 'border-teal-200 bg-teal-50/50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-300'
                    )}
                  >
                    <span>{formatTime(slot.start_time)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {unavailableSlots.length > 0 && (
            <div>
              <p className="mb-3 text-sm font-medium text-muted-foreground">
                Unavailable ({unavailableSlots.length})
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {unavailableSlots.map((slot) => (
                  <div
                    key={`${slot.start_time}-${slot.end_time}`}
                    className="flex flex-col items-center justify-center rounded-lg border border-muted bg-muted/30 px-3 py-2.5 text-sm font-medium text-muted-foreground line-through opacity-60"
                  >
                    <span>{formatTime(slot.start_time)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

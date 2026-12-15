'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Building2,
  UserRound,
  CalendarDays,
  Clock,
  IndianRupee,
  Video,
  MapPin,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useBookingStore } from '@/stores/booking-store'
import api from '@/lib/api'

function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const h = hours % 12 || 12
  return `${h}:${String(minutes).padStart(2, '0')} ${period}`
}

export function ConfirmBooking() {
  const router = useRouter()
  const {
    department,
    doctor,
    date,
    timeSlot,
    appointmentType,
    setAppointmentType,
    setStep,
    reset,
  } = useBookingStore()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleConfirm = async () => {
    if (!doctor || !department || !date || !timeSlot) {
      toast.error('Missing booking details. Please go back and try again.')
      return
    }

    try {
      setIsSubmitting(true)
      await api.post('/appointments', {
        doctor_id: doctor.id,
        department_id: department.id,
        appointment_date: format(date, 'yyyy-MM-dd'),
        start_time: timeSlot.start_time,
        end_time: timeSlot.end_time,
        type: appointmentType,
      })

      toast.success('Appointment booked successfully!', {
        description: `Your appointment with ${doctor.title} ${doctor.full_name} has been confirmed.`,
      })
      reset()
      router.push('/patient/appointments')
    } catch (err: unknown) {
      const message =
        (err as Record<string, Record<string, Record<string, string>>>)?.response?.data?.message ||
        'Failed to book appointment. Please try again.'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const isTelehealth = appointmentType === 'telehealth'

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep(4)}
          className="mt-0.5 shrink-0"
          disabled={isSubmitting}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Confirm Your Booking
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review the details below and confirm your appointment.
          </p>
        </div>
      </div>

      {/* Summary card */}
      <div className="rounded-xl border bg-card">
        <div className="divide-y">
          {/* Department */}
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Department</p>
              <p className="font-medium">{department?.name}</p>
            </div>
          </div>

          {/* Doctor */}
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
              <UserRound className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Doctor</p>
              <p className="font-medium">
                {doctor?.title} {doctor?.full_name}
              </p>
              <p className="text-xs text-muted-foreground">
                {doctor?.specialization}
              </p>
            </div>
          </div>

          {/* Date */}
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
              <CalendarDays className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="font-medium">
                {date ? format(date, 'EEEE, MMMM d, yyyy') : ''}
              </p>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Time Slot</p>
              <p className="font-medium">
                {timeSlot
                  ? `${formatTime(timeSlot.start_time)} - ${formatTime(timeSlot.end_time)}`
                  : ''}
              </p>
            </div>
          </div>

          {/* Appointment type toggle */}
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
                {isTelehealth ? (
                  <Video className="h-4.5 w-4.5" />
                ) : (
                  <MapPin className="h-4.5 w-4.5" />
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Appointment Type
                </p>
                <p className="font-medium">
                  {isTelehealth ? 'Telehealth (Video Call)' : 'In-Person Visit'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="telehealth-toggle" className="text-xs text-muted-foreground">
                Telehealth
              </Label>
              <Switch
                id="telehealth-toggle"
                checked={isTelehealth}
                onCheckedChange={(checked: boolean) =>
                  setAppointmentType(checked ? 'telehealth' : 'in_person')
                }
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>

        {/* Fee */}
        <div className="border-t bg-muted/30 px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Consultation Fee
            </span>
            <span className="flex items-center text-lg font-semibold text-foreground">
              <IndianRupee className="h-4 w-4" />
              {doctor?.consultation_fee}
            </span>
          </div>
        </div>
      </div>

      {/* Confirm button */}
      <Button
        onClick={handleConfirm}
        disabled={isSubmitting}
        className="w-full bg-teal-600 py-5 text-base font-semibold text-white hover:bg-teal-700"
        size="lg"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Booking...
          </>
        ) : (
          <>
            <CheckCircle2 className="mr-2 h-5 w-5" />
            Confirm Booking
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        You can cancel or reschedule from your appointments page.
      </p>
    </div>
  )
}

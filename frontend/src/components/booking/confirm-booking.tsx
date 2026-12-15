/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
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
  Users,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useBookingStore } from '@/stores/booking-store'
import api from '@/lib/api'
import type { FamilyMember } from '@/types'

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
    setAppointmentResult,
    setFamilyMember,
    familyMemberId,
    bookedForName,
    bookedForRelation,
    reset,
  } = useBookingStore()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingFor, setBookingFor] = useState<'myself' | 'family'>('myself')
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [loadingFamily, setLoadingFamily] = useState(false)

  useEffect(() => {
    if (bookingFor === 'family') {
      setLoadingFamily(true)
      api.get('/family-members')
        .then(({ data }) => setFamilyMembers(data.family_members))
        .catch(() => toast.error('Failed to load family members'))
        .finally(() => setLoadingFamily(false))
    } else {
      setFamilyMember(null, null, null)
    }
  }, [bookingFor, setFamilyMember])

  const handleConfirm = async () => {
    if (!doctor || !department || !date || !timeSlot) {
      toast.error('Missing booking details. Please go back and try again.')
      return
    }

    try {
      setIsSubmitting(true)
      const payload: Record<string, string> = {
        doctor_id: doctor.id,
        department_id: department.id,
        appointment_date: format(date, 'yyyy-MM-dd'),
        start_time: timeSlot.start_time,
        type: appointmentType,
      }
      if (familyMemberId) payload.family_member_id = familyMemberId
      if (bookedForName) payload.booked_for_name = bookedForName
      if (bookedForRelation) payload.booked_for_relation = bookedForRelation

      const { data } = await api.post('/appointments', payload)

      const appointment = data.appointment
      const fees = appointment.fees ?? 0

      if (fees > 0) {
        // Store appointment details and go to payment step
        setAppointmentResult(appointment.id, fees)
        toast.success('Appointment created! Please complete payment.', {
          description: `Your appointment with ${doctor.title} ${doctor.full_name} is pending payment.`,
        })
        setStep(6)
      } else {
        // Bundle covered or free — skip payment
        toast.success('Appointment booked successfully!', {
          description: `Your appointment with ${doctor.title} ${doctor.full_name} has been confirmed.`,
        })
        reset()
        router.push('/patient/appointments')
      }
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

      {/* Booking For section */}
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
            <Users className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Booking For</p>
            <p className="font-medium">
              {bookingFor === 'myself'
                ? 'Myself'
                : bookedForName
                  ? `${bookedForName} (${bookedForRelation})`
                  : 'Select a family member'}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setBookingFor('myself')}
            className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
              bookingFor === 'myself'
                ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                : 'border-border hover:bg-muted/50'
            }`}
            disabled={isSubmitting}
          >
            Myself
          </button>
          <button
            type="button"
            onClick={() => setBookingFor('family')}
            className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
              bookingFor === 'family'
                ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                : 'border-border hover:bg-muted/50'
            }`}
            disabled={isSubmitting}
          >
            Family Member
          </button>
        </div>

        {bookingFor === 'family' && (
          <div className="space-y-3">
            {loadingFamily ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : familyMembers.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center">
                <p className="text-sm text-muted-foreground">No family members added yet.</p>
                <Link
                  href="/patient/family"
                  className="mt-2 inline-block text-sm font-medium text-teal-600 hover:underline"
                >
                  Add Family Member
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {familyMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      setFamilyMember(member.id, member.full_name, member.relationship)
                    }
                    className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                      familyMemberId === member.id
                        ? 'border-teal-600 bg-teal-50 dark:bg-teal-950'
                        : 'border-border hover:bg-muted/50'
                    }`}
                    disabled={isSubmitting}
                  >
                    <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{member.full_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {member.relationship}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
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

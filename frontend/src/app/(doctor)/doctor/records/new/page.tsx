/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  FileText,
  Loader2,
  ArrowLeft,
  User,
  Calendar as CalendarIcon,
  Upload,
  CheckCircle2,
} from 'lucide-react'
import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const recordSchema = z.object({
  diagnosis: z.string().min(1, 'Diagnosis is required').min(10, 'Diagnosis must be at least 10 characters'),
  treatment_plan: z.string().min(1, 'Treatment plan is required').min(10, 'Treatment plan must be at least 10 characters'),
  notes: z.string().optional(),
})

type RecordFormValues = z.infer<typeof recordSchema>

export default function NewMedicalRecord() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedId = searchParams.get('appointment')

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string>(
    preselectedId || ''
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecordFormValues>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      diagnosis: '',
      treatment_plan: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== 'doctor') {
      router.push('/')
      return
    }
    fetchAppointments()
  }, [user, authLoading])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/appointments?role=doctor')
      const allAppointments: Appointment[] = normalizeAppointments(data.appointments || [])
      // Show completed appointments (doctor would write records for completed appointments)
      const eligible = allAppointments.filter(
        (a) => a.status === 'completed'
      )
      setAppointments(eligible)
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  const selectedAppointment = appointments.find(
    (a) => a.id === selectedAppointmentId
  )

  const onSubmit = async (data: RecordFormValues) => {
    if (!selectedAppointmentId) {
      toast.error('Please select an appointment')
      return
    }

    try {
      setSubmitting(true)
      await api.post('/medical-records', {
        patient_id: selectedAppointment!.patient_id,
        appointment_id: selectedAppointmentId,
        diagnosis: data.diagnosis,
        treatment_plan: data.treatment_plan,
        notes: data.notes || '',
      })
      toast.success('Medical record created successfully')
      router.push('/doctor/appointments')
    } catch (err: unknown) {
      const message =
        (err as Record<string, Record<string, Record<string, string>>>)?.response?.data?.message || 'Failed to create medical record'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Write Medical Record
            </h1>
            <p className="text-sm text-gray-500">
              Document diagnosis and treatment plan for a completed appointment
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Select Appointment */}
          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarIcon className="h-4 w-4 text-teal-600" />
                Select Appointment
              </CardTitle>
              <CardDescription>
                Choose a completed appointment to create a record for
              </CardDescription>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                  <FileText className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                  <p className="text-sm text-gray-500">
                    No completed appointments available for records.
                  </p>
                </div>
              ) : (
                <Select
                  value={selectedAppointmentId}
                  onValueChange={(val) => setSelectedAppointmentId(val as string)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose an appointment..." />
                  </SelectTrigger>
                  <SelectContent>
                    {appointments.map((apt) => (
                      <SelectItem key={apt.id} value={apt.id}>
                        {apt.patient?.full_name || 'Patient'} -{' '}
                        {format(parseISO(apt.appointment_date), 'MMM dd, yyyy')}{' '}
                        at {apt.start_time.slice(0, 5)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Patient Info Card */}
              {selectedAppointment && (
                <div className="mt-4 rounded-lg bg-teal-50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-teal-600">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium text-teal-900">
                        {selectedAppointment.patient?.full_name || 'Patient'}
                      </p>
                      <div className="flex gap-3 text-xs text-teal-600">
                        <span>
                          {format(
                            parseISO(selectedAppointment.appointment_date),
                            'EEEE, MMMM dd, yyyy'
                          )}
                        </span>
                        <span>
                          {selectedAppointment.start_time.slice(0, 5)} -{' '}
                          {selectedAppointment.end_time.slice(0, 5)}
                        </span>
                        <span className="capitalize">
                          {selectedAppointment.type === 'telehealth'
                            ? 'Telehealth'
                            : 'In-person'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medical Record Form */}
          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-teal-600" />
                Medical Record Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="diagnosis">
                  Diagnosis <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="diagnosis"
                  placeholder="Enter the diagnosis based on your examination and findings..."
                  className="min-h-24"
                  {...register('diagnosis')}
                />
                {errors.diagnosis && (
                  <p className="text-xs text-red-500">
                    {errors.diagnosis.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="treatment_plan">
                  Treatment Plan <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="treatment_plan"
                  placeholder="Outline the treatment plan including exercises, therapy sessions, medication..."
                  className="min-h-24"
                  {...register('treatment_plan')}
                />
                {errors.treatment_plan && (
                  <p className="text-xs text-red-500">
                    {errors.treatment_plan.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional observations, follow-up instructions, or notes..."
                  className="min-h-20"
                  {...register('notes')}
                />
              </div>

              {/* File Attachments Placeholder */}
              <div className="space-y-2">
                <Label>File Attachments</Label>
                <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 p-6 text-center transition-colors hover:border-teal-300 hover:bg-teal-50/50">
                  <Upload className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                  <p className="text-sm font-medium text-gray-600">
                    Drag and drop files here, or click to browse
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    X-rays, MRI scans, lab reports (PDF, JPG, PNG up to 10MB)
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() =>
                      toast.info('File upload will be available soon')
                    }
                  >
                    <Upload className="mr-1 h-3.5 w-3.5" />
                    Browse Files
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="gap-2 bg-teal-600 hover:bg-teal-700"
              disabled={submitting || !selectedAppointmentId}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Create Medical Record
                </>
              )}
            </Button>
          </div>
        </form>
    </div>
  )
}

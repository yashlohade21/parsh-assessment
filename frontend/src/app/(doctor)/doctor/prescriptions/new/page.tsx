/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { useForm, useFieldArray } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Pill,
  Loader2,
  ArrowLeft,
  User,
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react'
import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const medicationSchema = z.object({
  name: z.string().min(1, 'Medication name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().min(1, 'Duration is required'),
  instructions: z.string(),
})

const prescriptionSchema = z.object({
  medications: z.array(medicationSchema).min(1, 'At least one medication is required'),
  notes: z.string(),
})

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>

const FREQUENCY_OPTIONS = [
  { value: 'once_daily', label: 'Once daily' },
  { value: 'twice_daily', label: 'Twice daily' },
  { value: 'thrice_daily', label: 'Thrice daily' },
  { value: 'as_needed', label: 'As needed' },
]

export default function NewPrescription() {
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
  const [releaseNow, setReleaseNow] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      medications: [
        { name: '', dosage: '', frequency: 'once_daily', duration: '', instructions: '' },
      ],
      notes: '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'medications',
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
      // Show confirmed and completed appointments for prescriptions
      const eligible = allAppointments.filter(
        (a) => a.status === 'confirmed' || a.status === 'completed'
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

  const onSubmit = async (data: PrescriptionFormValues) => {
    if (!selectedAppointmentId || !selectedAppointment) {
      toast.error('Please select an appointment')
      return
    }

    try {
      setSubmitting(true)

      const response = await api.post('/prescriptions', {
        appointment_id: selectedAppointmentId,
        patient_id: selectedAppointment.patient_id,
        medications: data.medications.map((m) => ({
          name: m.name,
          dosage: m.dosage,
          frequency: m.frequency,
          duration: m.duration,
          notes: m.instructions || '',
        })),
        notes: data.notes || '',
      })

      // If release now is toggled, release the prescription
      if (releaseNow && response.data?.prescription?.id) {
        await api.patch(`/prescriptions/${response.data.prescription.id}/release`)
      }

      toast.success(
        releaseNow
          ? 'Prescription created and released to patient'
          : 'Prescription created successfully'
      )
      router.push('/doctor/appointments')
    } catch (err: unknown) {
      const message =
        (err as Record<string, Record<string, Record<string, string>>>)?.response?.data?.message || 'Failed to create prescription'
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
              Write Prescription
            </h1>
            <p className="text-sm text-gray-500">
              Create a prescription with medications for your patient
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
                Choose an appointment to prescribe medications for
              </CardDescription>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                  <Pill className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                  <p className="text-sm text-gray-500">
                    No eligible appointments available.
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
                        at {apt.start_time.slice(0, 5)} ({apt.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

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
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medications */}
          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Pill className="h-4 w-4 text-teal-600" />
                    Medications
                  </CardTitle>
                  <CardDescription>
                    Add medications to the prescription
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 border-teal-200 text-teal-700 hover:bg-teal-50"
                  onClick={() =>
                    append({
                      name: '',
                      dosage: '',
                      frequency: 'once_daily',
                      duration: '',
                      instructions: '',
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Medication
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.medications?.root && (
                <p className="text-sm text-red-500">
                  {errors.medications.root.message}
                </p>
              )}

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="relative rounded-lg border border-gray-200 bg-gray-50/50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-medium text-teal-700">
                      Medication #{index + 1}
                    </span>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="text-red-400 hover:bg-red-50 hover:text-red-600"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor={`med-name-${index}`} className="text-xs">
                        Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id={`med-name-${index}`}
                        placeholder="e.g., Ibuprofen"
                        {...register(`medications.${index}.name`)}
                      />
                      {errors.medications?.[index]?.name && (
                        <p className="text-xs text-red-500">
                          {errors.medications[index].name?.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={`med-dosage-${index}`}
                        className="text-xs"
                      >
                        Dosage <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id={`med-dosage-${index}`}
                        placeholder="e.g., 400mg"
                        {...register(`medications.${index}.dosage`)}
                      />
                      {errors.medications?.[index]?.dosage && (
                        <p className="text-xs text-red-500">
                          {errors.medications[index].dosage?.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Frequency <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={watch(`medications.${index}.frequency`)}
                        onValueChange={(val) =>
                          setValue(`medications.${index}.frequency`, val as string)
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          {FREQUENCY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.medications?.[index]?.frequency && (
                        <p className="text-xs text-red-500">
                          {errors.medications[index].frequency?.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={`med-duration-${index}`}
                        className="text-xs"
                      >
                        Duration <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id={`med-duration-${index}`}
                        placeholder="e.g., 7 days"
                        {...register(`medications.${index}.duration`)}
                      />
                      {errors.medications?.[index]?.duration && (
                        <p className="text-xs text-red-500">
                          {errors.medications[index].duration?.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label
                        htmlFor={`med-instructions-${index}`}
                        className="text-xs"
                      >
                        Instructions
                      </Label>
                      <Input
                        id={`med-instructions-${index}`}
                        placeholder="e.g., Take after meals with water"
                        {...register(`medications.${index}.instructions`)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Notes and Release */}
          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-base">Additional Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional notes for the patient or pharmacist..."
                  className="min-h-20"
                  {...register('notes')}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-teal-100 bg-teal-50/50 p-4">
                <div>
                  <p className="text-sm font-medium text-teal-900">
                    Release Now
                  </p>
                  <p className="text-xs text-teal-600">
                    Immediately make this prescription visible to the patient
                  </p>
                </div>
                <Switch
                  checked={releaseNow}
                  onCheckedChange={(checked) => setReleaseNow(checked)}
                />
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
                  {releaseNow ? 'Create & Release' : 'Create Prescription'}
                </>
              )}
            </Button>
          </div>
        </form>
    </div>
  )
}

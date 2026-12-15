/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, isToday, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  CheckCircle2,
  Video,
  MapPin,
  ClipboardList,
  FileText,
  Pill,
  ArrowRight,
  Stethoscope,
} from 'lucide-react'
import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export default function DoctorDashboard() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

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
      setAppointments(normalizeAppointments(data.appointments || []))
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  const todayAppointments = appointments.filter((a) =>
    isToday(parseISO(a.appointment_date))
  )
  const pendingToday = todayAppointments.filter((a) => a.status === 'pending')
  const completedToday = todayAppointments.filter((a) => a.status === 'completed')
  const uniquePatients = new Set(appointments.map((a) => a.patient_id)).size

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status })
      toast.success(
        status === 'confirmed'
          ? 'Appointment confirmed'
          : 'Appointment marked as completed'
      )
      fetchAppointments()
    } catch {
      toast.error('Failed to update appointment status')
    }
  }

  const statusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'default'
      case 'pending':
        return 'secondary'
      case 'completed':
        return 'outline'
      case 'cancelled':
        return 'destructive'
      case 'no_show':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-6">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-6 w-48" />
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Stethoscope className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, Dr. {user?.full_name?.split(' ').pop() || 'Doctor'}
              </h1>
              <p className="text-sm text-gray-500">
                {format(new Date(), 'EEEE, MMMM do, yyyy')}
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-teal-100 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Today&apos;s Appointments</p>
                  <p className="text-3xl font-bold text-teal-700">
                    {todayAppointments.length}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-600">
                  <CalendarIcon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-100 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Pending Consultations</p>
                  <p className="text-3xl font-bold text-amber-700">
                    {pendingToday.length}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <Clock className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-100 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Completed Today</p>
                  <p className="text-3xl font-bold text-green-700">
                    {completedToday.length}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-100 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Patients</p>
                  <p className="text-3xl font-bold text-blue-700">{uniquePatients}</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <Users className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="gap-2 border-teal-200 bg-white hover:bg-teal-50"
            onClick={() => router.push('/doctor/appointments')}
          >
            <ClipboardList className="h-4 w-4 text-teal-600" />
            View All Appointments
          </Button>
          <Button
            variant="outline"
            className="gap-2 border-teal-200 bg-white hover:bg-teal-50"
            onClick={() => router.push('/doctor/records/new')}
          >
            <FileText className="h-4 w-4 text-teal-600" />
            Write Record
          </Button>
          <Button
            variant="outline"
            className="gap-2 border-teal-200 bg-white hover:bg-teal-50"
            onClick={() => router.push('/doctor/prescriptions/new')}
          >
            <Pill className="h-4 w-4 text-teal-600" />
            Write Prescription
          </Button>
        </div>

        {/* Today's Schedule */}
        <Card className="bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarIcon className="h-5 w-5 text-teal-600" />
              Today&apos;s Schedule
            </CardTitle>
            <CardDescription>
              {todayAppointments.length === 0
                ? 'No appointments scheduled for today.'
                : `${todayAppointments.length} appointment${todayAppointments.length > 1 ? 's' : ''} scheduled`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {todayAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <CalendarIcon className="mb-3 h-12 w-12" />
                <p className="text-lg font-medium">No appointments today</p>
                <p className="text-sm">Enjoy your free day!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayAppointments
                  .sort((a, b) => a.start_time.localeCompare(b.start_time))
                  .map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between rounded-lg border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-center gap-4">
                        {/* Time indicator */}
                        <div className="flex flex-col items-center rounded-lg bg-teal-50 px-3 py-2">
                          <span className="text-xs text-gray-500">
                            {appointment.start_time.slice(0, 5)}
                          </span>
                          <span className="text-xs text-gray-400">to</span>
                          <span className="text-xs text-gray-500">
                            {appointment.end_time.slice(0, 5)}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-900">
                              {appointment.patient?.full_name || 'Patient'}
                            </p>
                            <Badge variant={statusColor(appointment.status)}>
                              {appointment.status}
                            </Badge>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                            {appointment.type === 'telehealth' ? (
                              <span className="flex items-center gap-1">
                                <Video className="h-3.5 w-3.5 text-blue-500" />
                                Telehealth
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-green-500" />
                                In-person
                              </span>
                            )}
                            {appointment.notes && (
                              <span className="text-xs text-gray-400">
                                - {appointment.notes}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {appointment.status === 'pending' && (
                          <Button
                            size="sm"
                            className="bg-teal-600 hover:bg-teal-700"
                            onClick={() =>
                              handleUpdateStatus(appointment.id, 'confirmed')
                            }
                          >
                            Confirm
                          </Button>
                        )}
                        {(appointment.status === 'confirmed' ||
                          appointment.status === 'pending') && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-green-200 text-green-700 hover:bg-green-50"
                            onClick={() =>
                              handleUpdateStatus(appointment.id, 'completed')
                            }
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            Complete
                          </Button>
                        )}
                        {appointment.type === 'telehealth' &&
                          appointment.status === 'confirmed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-blue-200 text-blue-700 hover:bg-blue-50"
                              onClick={() =>
                                router.push(`/telehealth/${appointment.id}`)
                              }
                            >
                              <Video className="mr-1 h-3.5 w-3.5" />
                              Start
                            </Button>
                          )}
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {todayAppointments.length > 0 && (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="ghost"
                  className="gap-1 text-teal-600 hover:text-teal-700"
                  onClick={() => router.push('/doctor/appointments')}
                >
                  View all appointments
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  )
}

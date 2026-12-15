/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO, isToday } from 'date-fns'
import { toast } from 'sonner'
import {
  Calendar as CalendarIcon,
  Video,
  MapPin,
  CheckCircle2,
  FileText,
  Pill,
  Loader2,
  User,
  Phone,
  Mail,
  X,
} from 'lucide-react'
import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

export default function DoctorAppointments() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [activeTab, setActiveTab] = useState('all')
  const [patientDialogOpen, setPatientDialogOpen] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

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

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      setUpdatingId(id)
      await api.patch(`/appointments/${id}/status`, { status })
      toast.success(
        status === 'confirmed'
          ? 'Appointment confirmed'
          : status === 'completed'
            ? 'Appointment marked as completed'
            : 'Appointment marked as no-show'
      )
      fetchAppointments()
    } catch {
      toast.error('Failed to update appointment status')
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredAppointments = appointments.filter((a) => {
    const matchesDate = selectedDate
      ? format(parseISO(a.appointment_date), 'yyyy-MM-dd') ===
        format(selectedDate, 'yyyy-MM-dd')
      : true

    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'pending' && a.status === 'pending') ||
      (activeTab === 'confirmed' && a.status === 'confirmed') ||
      (activeTab === 'completed' && a.status === 'completed')

    return matchesDate && matchesTab
  })

  const sortedAppointments = filteredAppointments.sort((a, b) => {
    const dateCompare = b.appointment_date.localeCompare(a.appointment_date)
    if (dateCompare !== 0) return dateCompare
    return a.start_time.localeCompare(b.start_time)
  })

  const statusVariant = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'default' as const
      case 'pending':
        return 'secondary' as const
      case 'completed':
        return 'outline' as const
      case 'cancelled':
        return 'destructive' as const
      case 'no_show':
        return 'destructive' as const
      default:
        return 'secondary' as const
    }
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-12 w-full max-w-md" />
          <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
            <p className="text-sm text-gray-500">
              Manage your patient appointments
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Date Filter */}
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className="gap-2 border-teal-200 bg-white"
                  />
                }
              >
                <CalendarIcon className="h-4 w-4 text-teal-600" />
                {selectedDate
                  ? format(selectedDate, 'MMM dd, yyyy')
                  : 'Filter by date'}
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                />
                {selectedDate && (
                  <div className="border-t p-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-gray-500"
                      onClick={() => setSelectedDate(undefined)}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Clear date filter
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Status Tabs and Table */}
        <Card className="bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-4">
            <Tabs defaultValue="all" onValueChange={(val) => setActiveTab(val as string)}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">
                  All ({appointments.length})
                </TabsTrigger>
                <TabsTrigger value="pending">
                  Pending (
                  {appointments.filter((a) => a.status === 'pending').length})
                </TabsTrigger>
                <TabsTrigger value="confirmed">
                  Confirmed (
                  {appointments.filter((a) => a.status === 'confirmed').length})
                </TabsTrigger>
                <TabsTrigger value="completed">
                  Completed (
                  {appointments.filter((a) => a.status === 'completed').length})
                </TabsTrigger>
              </TabsList>

              {['all', 'pending', 'confirmed', 'completed'].map((tab) => (
                <TabsContent key={tab} value={tab}>
                  {sortedAppointments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                      <CalendarIcon className="mb-3 h-10 w-10" />
                      <p className="font-medium">No appointments found</p>
                      <p className="text-sm">
                        {selectedDate
                          ? 'Try clearing the date filter.'
                          : 'No appointments match this filter.'}
                      </p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Patient</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Time</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortedAppointments.map((appointment) => (
                          <TableRow key={appointment.id}>
                            <TableCell>
                              <button
                                className="font-medium text-teal-700 underline-offset-2 hover:underline"
                                onClick={() => {
                                  setSelectedAppointment(appointment)
                                  setPatientDialogOpen(true)
                                }}
                              >
                                {appointment.patient?.full_name || 'Unknown'}
                              </button>
                            </TableCell>
                            <TableCell>
                              <span className="text-gray-700">
                                {format(
                                  parseISO(appointment.appointment_date),
                                  'MMM dd, yyyy'
                                )}
                              </span>
                              {isToday(parseISO(appointment.appointment_date)) && (
                                <Badge
                                  variant="secondary"
                                  className="ml-2 text-xs"
                                >
                                  Today
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-gray-600">
                              {appointment.start_time.slice(0, 5)} -{' '}
                              {appointment.end_time.slice(0, 5)}
                            </TableCell>
                            <TableCell>
                              {appointment.type === 'telehealth' ? (
                                <span className="flex items-center gap-1 text-blue-600">
                                  <Video className="h-3.5 w-3.5" />
                                  Telehealth
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-green-600">
                                  <MapPin className="h-3.5 w-3.5" />
                                  In-person
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusVariant(appointment.status)}>
                                {appointment.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                {appointment.status === 'pending' && (
                                  <Button
                                    size="xs"
                                    className="bg-teal-600 hover:bg-teal-700"
                                    disabled={updatingId === appointment.id}
                                    onClick={() =>
                                      handleUpdateStatus(
                                        appointment.id,
                                        'confirmed'
                                      )
                                    }
                                  >
                                    {updatingId === appointment.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      'Confirm'
                                    )}
                                  </Button>
                                )}
                                {(appointment.status === 'confirmed' ||
                                  appointment.status === 'pending') && (
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    className="border-green-200 text-green-700 hover:bg-green-50"
                                    disabled={updatingId === appointment.id}
                                    onClick={() =>
                                      handleUpdateStatus(
                                        appointment.id,
                                        'completed'
                                      )
                                    }
                                  >
                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                    Complete
                                  </Button>
                                )}
                                {appointment.status === 'completed' && (
                                  <>
                                    <Button
                                      size="xs"
                                      variant="ghost"
                                      className="text-teal-600"
                                      onClick={() =>
                                        router.push(
                                          `/doctor/records/new?appointment=${appointment.id}`
                                        )
                                      }
                                    >
                                      <FileText className="mr-1 h-3 w-3" />
                                      Record
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="ghost"
                                      className="text-teal-600"
                                      onClick={() =>
                                        router.push(
                                          `/doctor/prescriptions/new?appointment=${appointment.id}`
                                        )
                                      }
                                    >
                                      <Pill className="mr-1 h-3 w-3" />
                                      Rx
                                    </Button>
                                  </>
                                )}
                                {appointment.type === 'telehealth' &&
                                  appointment.status === 'confirmed' && (
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      className="border-blue-200 text-blue-700 hover:bg-blue-50"
                                      onClick={() =>
                                        router.push(
                                          `/telehealth/${appointment.id}`
                                        )
                                      }
                                    >
                                      <Video className="mr-1 h-3 w-3" />
                                      Start
                                    </Button>
                                  )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Patient Details Dialog */}
        <Dialog
          open={patientDialogOpen}
          onOpenChange={setPatientDialogOpen}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Patient Details</DialogTitle>
              <DialogDescription>
                Information for the selected appointment
              </DialogDescription>
            </DialogHeader>
            {selectedAppointment && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-600">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {selectedAppointment.patient?.full_name || 'Unknown'}
                    </p>
                    <p className="text-sm text-gray-500">Patient</p>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg bg-gray-50 p-3">
                  {selectedAppointment.patient?.email && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Mail className="h-4 w-4 text-gray-400" />
                      {selectedAppointment.patient.email}
                    </div>
                  )}
                  {selectedAppointment.patient?.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone className="h-4 w-4 text-gray-400" />
                      {selectedAppointment.patient.phone}
                    </div>
                  )}
                  {selectedAppointment.patient?.gender && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="h-4 w-4 text-gray-400" />
                      {selectedAppointment.patient.gender}
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-lg bg-teal-50 p-3">
                  <p className="text-sm font-medium text-teal-800">
                    Appointment Details
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm text-teal-700">
                    <div>
                      <span className="text-teal-500">Date:</span>{' '}
                      {format(
                        parseISO(selectedAppointment.appointment_date),
                        'MMM dd, yyyy'
                      )}
                    </div>
                    <div>
                      <span className="text-teal-500">Time:</span>{' '}
                      {selectedAppointment.start_time.slice(0, 5)} -{' '}
                      {selectedAppointment.end_time.slice(0, 5)}
                    </div>
                    <div>
                      <span className="text-teal-500">Type:</span>{' '}
                      {selectedAppointment.type === 'telehealth'
                        ? 'Telehealth'
                        : 'In-person'}
                    </div>
                    <div>
                      <span className="text-teal-500">Status:</span>{' '}
                      {selectedAppointment.status}
                    </div>
                  </div>
                  {selectedAppointment.notes && (
                    <p className="text-sm text-teal-600">
                      <span className="text-teal-500">Notes:</span>{' '}
                      {selectedAppointment.notes}
                    </p>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
    </div>
  )
}

/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  Calendar,
  X,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  Video,
  MapPin,
  Loader2,
} from 'lucide-react'

import { useBookingStore } from '@/stores/booking-store'
import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment } from '@/types'

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

const statusStyles: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  confirmed: { bg: 'bg-blue-100', text: 'text-blue-800' },
  completed: { bg: 'bg-green-100', text: 'text-green-800' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-800' },
  no_show: { bg: 'bg-gray-100', text: 'text-gray-800' },
}

function StatusBadge({ status }: { status: string }) {
  const style = statusStyles[status] || statusStyles.no_show
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

function TypeBadge({ type }: { type: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {type === 'in_person' ? (
        <>
          <MapPin className="h-3 w-3" />
          In Person
        </>
      ) : (
        <>
          <Video className="h-3 w-3" />
          Telehealth
        </>
      )}
    </span>
  )
}

function AppointmentsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-96" />
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    </div>
  )
}

type TabValue = 'all' | 'upcoming' | 'completed' | 'cancelled'

export default function AppointmentsPage() {
  const { isLoading: authLoading } = useAuth()
  const router = useRouter()
  const prefill = useBookingStore((s) => s.prefill)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabValue>('all')
  const [cancelReason, setCancelReason] = useState('')
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const fetchAppointments = async (status?: string) => {
    try {
      setLoading(true)
      const params: Record<string, string> = {}
      if (status && status !== 'all') {
        if (status === 'upcoming') {
          params.status = 'confirmed,pending'
        } else {
          params.status = status
        }
      }
      const { data } = await api.get('/appointments', { params })
      setAppointments(normalizeAppointments(data.appointments || []))
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading) {
      fetchAppointments(activeTab)
    }
  }, [authLoading, activeTab])

  const handleCancelClick = (apt: Appointment) => {
    setSelectedApt(apt)
    setCancelReason('')
    setCancelDialogOpen(true)
  }

  const handleCancelConfirm = async () => {
    if (!selectedApt) return
    setSubmitting(true)
    try {
      await api.patch(`/appointments/${selectedApt.id}`, {
        status: 'cancelled',
        cancellation_reason: cancelReason || 'Cancelled by patient',
      })
      toast.success('Appointment cancelled successfully')
      setCancelDialogOpen(false)
      setSelectedApt(null)
      setCancelReason('')
      fetchAppointments(activeTab)
    } catch (err: unknown) {
      toast.error((err as Record<string, Record<string, Record<string, string>>>)?.response?.data?.message || 'Failed to cancel appointment')
    } finally {
      setSubmitting(false)
    }
  }

  const canCancel = (apt: Appointment) => {
    return apt.status === 'pending' || apt.status === 'confirmed'
  }

  const canReschedule = (apt: Appointment) => {
    return apt.status === 'pending' || apt.status === 'confirmed'
  }

  const canRebook = (apt: Appointment) => {
    return apt.status === 'completed' || apt.status === 'cancelled'
  }

  const handleRebook = (apt: Appointment) => {
    if (!apt.doctor || !apt.department) {
      toast.error('Missing doctor or department info for rebooking')
      return
    }
    prefill(apt.department, apt.doctor)
    router.push('/book')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Appointments</h1>
        <p className="text-muted-foreground mt-1">View and manage your appointments.</p>
      </div>

      <Tabs
        defaultValue="all"
        onValueChange={(val) => setActiveTab(val as TabValue)}
      >
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>

        {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((tab) => (
        <TabsContent key={tab} value={tab} className="mt-4">
          {loading ? (
            <AppointmentsSkeleton />
          ) : appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Calendar className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">
                No appointments found
              </h3>
              <p className="text-muted-foreground mb-4">
                {activeTab === 'upcoming'
                  ? "You don't have any upcoming appointments."
                  : activeTab === 'completed'
                  ? "You don't have any completed appointments yet."
                  : activeTab === 'cancelled'
                  ? "You don't have any cancelled appointments."
                  : "You haven't booked any appointments yet."}
              </p>
              <Link href="/book">
                <Button>Book an Appointment</Button>
              </Link>
            </div>
          ) : (
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead className="hidden md:table-cell">Department</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((apt) => (
                    <TableRow key={apt.id}>
                      <TableCell className="font-medium">
                        {format(parseISO(apt.appointment_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>
                        {apt.start_time?.slice(0, 5)} - {apt.end_time?.slice(0, 5)}
                      </TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">
                            {apt.doctor?.title} {apt.doctor?.full_name || 'Doctor'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">
                        {apt.department?.name || '-'}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <TypeBadge type={apt.type} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={apt.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canReschedule(apt) && (
                            <Link href="/book">
                              <Button variant="ghost" size="icon-sm" title="Reschedule">
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canCancel(apt) && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="Cancel"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => handleCancelClick(apt)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                          {canRebook(apt) && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="Rebook"
                              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                              onClick={() => handleRebook(apt)}
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                          {apt.type === 'telehealth' && apt.status === 'confirmed' && (
                            <Link href={`/telehealth/${apt.id}`}>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Join Video Call"
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <Video className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {apt.status === 'cancelled' && apt.cancellation_reason && (
                            <span
                              className="text-xs text-muted-foreground max-w-[120px] truncate"
                              title={apt.cancellation_reason}
                            >
                              {apt.cancellation_reason}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
        ))}
      </Tabs>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Cancel Appointment
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this appointment?
            </DialogDescription>
          </DialogHeader>

          {selectedApt && (
            <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
              <p>
                <span className="font-medium">Doctor:</span>{' '}
                {selectedApt.doctor?.title} {selectedApt.doctor?.full_name}
              </p>
              <p>
                <span className="font-medium">Date:</span>{' '}
                {format(parseISO(selectedApt.appointment_date), 'EEEE, MMMM d, yyyy')}
              </p>
              <p>
                <span className="font-medium">Time:</span>{' '}
                {selectedApt.start_time?.slice(0, 5)} - {selectedApt.end_time?.slice(0, 5)}
              </p>
            </div>
          )}

          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            <p className="font-medium mb-1">Cancellation Policy</p>
            <p>
              Cancellations made less than 24 hours before the appointment may be
              subject to a cancellation fee. Please review our cancellation policy
              or contact the clinic for details.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason for cancellation (optional)</Label>
            <Textarea
              id="cancel-reason"
              placeholder="Please let us know why you are cancelling..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" />}
            >
              Keep Appointment
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleCancelConfirm}
              disabled={submitting}
            >
              {submitting && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Yes, Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

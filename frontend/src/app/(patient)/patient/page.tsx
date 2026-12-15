/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Pill,
  Plus,
  User,
  Video,
  MapPin,
  Package,
} from 'lucide-react'

import api from '@/lib/api'
import { normalizeAppointments } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Appointment, PatientBundle } from '@/types'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

interface DashboardData {
  upcomingAppointments: Appointment[]
  stats: {
    totalAppointments: number
    completedAppointments: number
    upcomingCount: number
  }
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  no_show: 'bg-gray-100 text-gray-800',
}

const typeIcons: Record<string, React.ReactNode> = {
  in_person: <MapPin className="h-3.5 w-3.5" />,
  telehealth: <Video className="h-3.5 w-3.5" />,
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div>
        <Skeleton className="h-6 w-48 mb-4" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function PatientDashboard() {
  const { user, isLoading: authLoading } = useAuth()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [bundles, setBundles] = useState<PatientBundle[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const [dashRes, bundlesRes] = await Promise.all([
          api.get('/patients/dashboard'),
          api.get('/bundles/my-bundles'),
        ])
        const raw = dashRes.data
        const dashData: DashboardData = {
          upcomingAppointments: normalizeAppointments(raw.upcoming_appointments || []),
          stats: {
            totalAppointments: raw.stats?.total_appointments || 0,
            completedAppointments: raw.stats?.completed_appointments || 0,
            upcomingCount: (raw.upcoming_appointments || []).length,
          },
        }
        setDashboard(dashData)
        // Backend returns { active_bundles, expired_bundles, total }
        // Each bundle has bundle_packages (Supabase FK key) instead of bundle
        const rawBundles = bundlesRes.data.active_bundles || bundlesRes.data.bundles || []
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setBundles(rawBundles.map((b: Record<string, any>) => ({
          ...b,
          bundle: b.bundle_packages ? {
            ...b.bundle_packages,
            department: b.bundle_packages.departments || b.bundle_packages.department || null,
          } : b.bundle || null,
        })))
      } catch {
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      fetchDashboard()
    }
  }, [authLoading])

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <DashboardSkeleton />
      </div>
    )
  }

  const stats = dashboard?.stats
  const upcoming = dashboard?.upcomingAppointments?.slice(0, 3) || []

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {user?.full_name?.split(' ')[0] || 'Patient'}
        </h1>
        <p className="text-muted-foreground mt-1">
          Here is an overview of your health journey.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-teal-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Appointments</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats?.totalAppointments ?? 0}
                </p>
              </div>
              <div className="rounded-full bg-teal-50 p-3 text-teal-600">
                <Calendar className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats?.completedAppointments ?? 0}
                </p>
              </div>
              <div className="rounded-full bg-green-50 p-3 text-green-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Upcoming</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats?.upcomingCount ?? 0}
                </p>
              </div>
              <div className="rounded-full bg-blue-50 p-3 text-blue-600">
                <Clock className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Appointments */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Upcoming Appointments</h2>
          <Link href="/patient/appointments">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No upcoming appointments.</p>
              <Link href="/book">
                <Button className="mt-4" size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Book an Appointment
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {upcoming.map((apt) => (
              <Card key={apt.id} className="hover:ring-2 hover:ring-teal-200 transition-all">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[apt.status] || 'bg-gray-100 text-gray-800'}`}>
                      {apt.status.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {typeIcons[apt.type]}
                      {apt.type === 'in_person' ? 'In Person' : 'Telehealth'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-teal-600" />
                      <span className="font-medium text-foreground">
                        {apt.doctor?.title} {apt.doctor?.full_name || 'Doctor'}
                      </span>
                    </div>
                    {apt.department && (
                      <p className="text-xs text-muted-foreground pl-6">
                        {apt.department.name}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 text-teal-600" />
                      <span>
                        {format(parseISO(apt.appointment_date), 'EEE, MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4 text-teal-600" />
                      <span>
                        {apt.start_time?.slice(0, 5)} - {apt.end_time?.slice(0, 5)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/book">
            <Card className="cursor-pointer hover:ring-2 hover:ring-teal-200 transition-all group">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="rounded-full bg-teal-50 p-3 text-teal-600 group-hover:bg-teal-100 transition-colors">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Book New Appointment</p>
                  <p className="text-xs text-muted-foreground">Schedule a visit with a doctor</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/patient/records">
            <Card className="cursor-pointer hover:ring-2 hover:ring-teal-200 transition-all group">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="rounded-full bg-blue-50 p-3 text-blue-600 group-hover:bg-blue-100 transition-colors">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-foreground">View Records</p>
                  <p className="text-xs text-muted-foreground">Access your medical records</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/patient/prescriptions">
            <Card className="cursor-pointer hover:ring-2 hover:ring-teal-200 transition-all group">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="rounded-full bg-purple-50 p-3 text-purple-600 group-hover:bg-purple-100 transition-colors">
                  <Pill className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-foreground">My Prescriptions</p>
                  <p className="text-xs text-muted-foreground">View your prescriptions</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>

      {/* Active Bundles */}
      {bundles.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Active Bundles</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.map((b) => (
              <Card key={b.id} className="border-l-4 border-l-purple-500">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-full bg-purple-50 p-2 text-purple-600">
                      <Package className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {b.bundle?.name || 'Bundle Package'}
                      </p>
                      {b.bundle?.department && (
                        <p className="text-xs text-muted-foreground">
                          {b.bundle.department.name}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Sessions remaining
                        </span>
                        <span className="text-lg font-bold text-purple-600">
                          {b.sessions_remaining}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Expires: {format(parseISO(b.expires_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

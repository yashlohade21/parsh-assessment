/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { DollarSign, Users, Building2, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface ReportData {
  period: string
  revenue: {
    total: number
    completed: number
    bundle_sales: number
    by_department: Record<string, number>
  }
  utilization: {
    appointments_per_doctor: Record<string, number>
  }
  appointment_breakdown: Record<string, number>
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true)
        const params: Record<string, string> = {}
        if (dateFrom) params.from = dateFrom
        if (dateTo) params.to = dateTo
        const { data } = await api.get('/admin/reports', { params })
        setReportData(data)
      } catch {
        toast.error('Failed to load reports')
      } finally {
        setLoading(false)
      }
    }
    fetchReports()
  }, [dateFrom, dateTo])

  const totalRevenue = reportData?.revenue?.total ?? 0
  const completedRevenue = reportData?.revenue?.completed ?? 0
  const bundleRevenue = reportData?.revenue?.bundle_sales ?? 0
  const appointmentBreakdown = reportData?.appointment_breakdown ?? {}
  const totalAppointments = Object.values(appointmentBreakdown).reduce((s, v) => s + v, 0)
  const utilizationMap = reportData?.utilization?.appointments_per_doctor ?? {}
  const revenueByDept = reportData?.revenue?.by_department ?? {}

  if (loading) {
    return <ReportsSkeleton />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            {reportData?.period
              ? `Report period: ${reportData.period}`
              : 'Detailed clinic performance metrics'}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">From</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">To</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-40"
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="mt-1 text-2xl font-bold">${totalRevenue.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-950/30">
                <DollarSign className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed Revenue</p>
                <p className="mt-1 text-2xl font-bold">${completedRevenue.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-blue-50 p-2.5 dark:bg-blue-950/30">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Appointments</p>
                <p className="mt-1 text-2xl font-bold">{totalAppointments}</p>
              </div>
              <div className="rounded-lg bg-purple-50 p-2.5 dark:bg-purple-950/30">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Bundle Sales</p>
                <p className="mt-1 text-2xl font-bold">${bundleRevenue.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-950/30">
                <Building2 className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appointment Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Appointment Breakdown</CardTitle>
            <CardDescription>Appointments by status this period</CardDescription>
          </CardHeader>
          <CardContent>
            {Object.keys(appointmentBreakdown).length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Count</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(appointmentBreakdown).map(([status, count]) => (
                    <TableRow key={status}>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                No appointment data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Doctor Utilization */}
        <Card>
          <CardHeader>
            <CardTitle>Doctor Utilization</CardTitle>
            <CardDescription>Appointments per doctor this period</CardDescription>
          </CardHeader>
          <CardContent>
            {Object.keys(utilizationMap).length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Doctor ID</TableHead>
                    <TableHead className="text-right">Appointments</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(utilizationMap)
                    .sort(([, a], [, b]) => b - a)
                    .map(([doctorId, count]) => (
                      <TableRow key={doctorId}>
                        <TableCell className="font-mono text-xs">
                          {doctorId.slice(0, 8)}...
                        </TableCell>
                        <TableCell className="text-right font-medium">{count}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                No utilization data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue by Department */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue by Department</CardTitle>
          <CardDescription>Revenue distribution across departments</CardDescription>
        </CardHeader>
        <CardContent>
          {Object.keys(revenueByDept).length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department ID</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(revenueByDept)
                  .sort(([, a], [, b]) => b - a)
                  .map(([deptId, revenue]) => (
                    <TableRow key={deptId}>
                      <TableCell className="font-mono text-xs">
                        {deptId === 'unknown' ? 'Unassigned' : `${deptId.slice(0, 8)}...`}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${revenue.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              No department revenue data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ReportsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-40" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-20" />
                </div>
                <Skeleton className="h-10 w-10 rounded-lg" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[200px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[200px] w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

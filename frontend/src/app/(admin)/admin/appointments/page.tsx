'use client'

import { useEffect, useState, useCallback } from 'react'
import { format } from 'date-fns'
import { Clock, User, Stethoscope } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import { normalizeDoctors, normalizeAppointments } from '@/lib/normalize'
import type { Appointment, Department, Doctor } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const statusConfig: Record<
  string,
  { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }
> = {
  pending: { variant: 'outline', label: 'Pending' },
  confirmed: { variant: 'default', label: 'Confirmed' },
  completed: { variant: 'secondary', label: 'Completed' },
  cancelled: { variant: 'destructive', label: 'Cancelled' },
  no_show: { variant: 'destructive', label: 'No Show' },
}

const KANBAN_COLUMNS = ['pending', 'confirmed', 'completed', 'cancelled'] as const

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)

  const [statusFilter, setStatusFilter] = useState('all')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [doctorFilter, setDoctorFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [viewMode, setViewMode] = useState<string>('table')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [aptsRes, deptsRes, docsRes] = await Promise.all([
        api.get('/admin/appointments'),
        api.get('/admin/departments'),
        api.get('/admin/doctors'),
      ])
      setAppointments(normalizeAppointments(aptsRes.data.appointments || []))
      setDepartments(deptsRes.data.departments || [])
      setDoctors(normalizeDoctors(docsRes.data.doctors || []))
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredAppointments = appointments.filter((apt) => {
    if (statusFilter !== 'all' && apt.status !== statusFilter) return false
    if (departmentFilter !== 'all' && apt.department_id !== departmentFilter) return false
    if (doctorFilter !== 'all' && apt.doctor_id !== doctorFilter) return false
    if (dateFrom && apt.appointment_date < dateFrom) return false
    if (dateTo && apt.appointment_date > dateTo) return false
    return true
  })

  const getKanbanAppointments = (status: string) =>
    filteredAppointments.filter((apt) => apt.status === status)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">All Appointments</h1>
        <p className="text-muted-foreground">
          View and manage all clinic appointments
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">From</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">To</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v || 'all')}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no_show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Department</label>
              <Select value={departmentFilter} onValueChange={(v) => setDepartmentFilter(v || 'all')}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Doctor</label>
              <Select value={doctorFilter} onValueChange={(v) => setDoctorFilter(v || 'all')}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Doctors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Doctors</SelectItem>
                  {doctors.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.title} {doc.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setStatusFilter('all')
                setDepartmentFilter('all')
                setDoctorFilter('all')
                setDateFrom('')
                setDateTo('')
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* View Toggle + Content */}
      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v || 'table')}>
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="table">Table View</TabsTrigger>
            <TabsTrigger value="kanban">Kanban View</TabsTrigger>
          </TabsList>
          <p className="text-sm text-muted-foreground">
            {filteredAppointments.length} appointment{filteredAppointments.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Table View */}
        <TabsContent value="table">
          <Card>
            <CardContent className="pt-4">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : filteredAppointments.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No appointments match the current filters
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patient</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Fees</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAppointments.map((apt) => (
                      <TableRow key={apt.id}>
                        <TableCell className="font-medium">
                          {apt.patient?.full_name || 'N/A'}
                        </TableCell>
                        <TableCell>
                          {apt.doctor
                            ? `${apt.doctor.title} ${apt.doctor.full_name}`
                            : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {apt.department?.name ||
                            departments.find((d) => d.id === apt.department_id)?.name ||
                            'N/A'}
                        </TableCell>
                        <TableCell>
                          {format(new Date(apt.appointment_date), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell>
                          {apt.start_time} - {apt.end_time}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {apt.type === 'telehealth' ? 'Telehealth' : 'In Person'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              statusConfig[apt.status]?.variant || 'outline'
                            }
                          >
                            {statusConfig[apt.status]?.label || apt.status}
                          </Badge>
                        </TableCell>
                        <TableCell>${apt.fees}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Kanban View */}
        <TabsContent value="kanban">
          {loading ? (
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-96 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {KANBAN_COLUMNS.map((status) => {
                const items = getKanbanAppointments(status)
                const config = statusConfig[status]
                return (
                  <div key={status} className="space-y-3">
                    <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                      <span className="text-sm font-semibold">{config.label}</span>
                      <Badge variant="secondary" className="text-xs">
                        {items.length}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {items.length === 0 ? (
                        <p className="py-8 text-center text-xs text-muted-foreground">
                          No appointments
                        </p>
                      ) : (
                        items.map((apt) => (
                          <Card key={apt.id} className="cursor-default">
                            <CardContent className="p-3 space-y-2">
                              <div className="flex items-start justify-between">
                                <div className="flex items-center gap-1.5 text-sm font-medium">
                                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                                  {apt.patient?.full_name || 'Patient'}
                                </div>
                                <Badge variant="outline" className="text-[10px]">
                                  {apt.type === 'telehealth' ? 'TH' : 'IP'}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Stethoscope className="h-3 w-3" />
                                {apt.doctor
                                  ? `${apt.doctor.title} ${apt.doctor.full_name}`
                                  : 'Doctor'}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {format(new Date(apt.appointment_date), 'MMM d')} at{' '}
                                {apt.start_time}
                              </div>
                              <div className="text-xs font-medium text-right">
                                ${apt.fees}
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  Clock,
  Calendar as CalendarIcon,
  Loader2,
  ArrowLeft,
  Save,
  Ban,
  Plus,
  Trash2,
} from 'lucide-react'
import api from '@/lib/api'
import { useAuth } from '@/hooks/use-auth'
import type { DoctorAvailability } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const DAYS_OF_WEEK = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
]

const SLOT_DURATIONS = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '60 min' },
]

interface AvailabilityRow {
  day_of_week: number
  is_active: boolean
  start_time: string
  end_time: string
  slot_duration_minutes: number
}

interface BlockedDate {
  date: string
  reason: string
  id?: string
}

export default function AvailabilityManager() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [doctorId, setDoctorId] = useState<string>('')

  // Weekly schedule state
  const [schedule, setSchedule] = useState<AvailabilityRow[]>(
    DAYS_OF_WEEK.map((day) => ({
      day_of_week: day.value,
      is_active: day.value >= 1 && day.value <= 5, // Mon-Fri active by default
      start_time: '09:00',
      end_time: '17:00',
      slot_duration_minutes: 30,
    }))
  )

  // Blocked dates state
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([])
  const [newBlockDate, setNewBlockDate] = useState<Date | undefined>(undefined)
  const [newBlockReason, setNewBlockReason] = useState('')
  const [addingBlock, setAddingBlock] = useState(false)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role !== 'doctor') {
      router.push('/')
      return
    }
    fetchDoctorAndAvailability()
  }, [user, authLoading])

  const fetchDoctorAndAvailability = async () => {
    try {
      setLoading(true)
      // First we need the doctor ID - we can get it from the user's profile
      // The user object has the user_id, we need the doctor record
      await api.get('/auth/me')

      // Try to get doctor profile - the backend might have an endpoint for this
      // or we can use the user ID to find the doctor
      let docId = ''
      try {
        const { data: doctorData } = await api.get(`/doctors/me`)
        docId = doctorData.doctor?.id || doctorData.id || ''
      } catch {
        // Fallback: try getting from appointments
        try {
          const { data: apptData } = await api.get('/appointments?role=doctor')
          if (apptData.appointments?.length > 0) {
            docId = apptData.appointments[0].doctor_id
          }
        } catch {
          // ignore
        }
      }

      if (docId) {
        setDoctorId(docId)
        try {
          const { data: availData } = await api.get(
            `/doctors/${docId}/availability`
          )
          const existing: DoctorAvailability[] = availData.availability || []

          if (existing.length > 0) {
            // Map existing availability to our schedule format
            const updatedSchedule = DAYS_OF_WEEK.map((day) => {
              const match = existing.find(
                (a) => a.day_of_week === day.value
              )
              if (match) {
                return {
                  day_of_week: match.day_of_week,
                  is_active: match.is_active,
                  start_time: match.start_time.slice(0, 5),
                  end_time: match.end_time.slice(0, 5),
                  slot_duration_minutes: match.slot_duration_minutes,
                }
              }
              return {
                day_of_week: day.value,
                is_active: false,
                start_time: '09:00',
                end_time: '17:00',
                slot_duration_minutes: 30,
              }
            })
            setSchedule(updatedSchedule)
          }
        } catch {
          // Use defaults if fetch fails
        }
      }
    } catch {
      toast.error('Failed to load availability data')
    } finally {
      setLoading(false)
    }
  }

  const updateScheduleRow = (
    dayOfWeek: number,
    updates: Partial<AvailabilityRow>
  ) => {
    setSchedule((prev) =>
      prev.map((row) =>
        row.day_of_week === dayOfWeek ? { ...row, ...updates } : row
      )
    )
  }

  const handleSaveSchedule = async () => {
    if (!doctorId) {
      toast.error('Doctor profile not found. Please try refreshing.')
      return
    }

    try {
      setSaving(true)
      const availability = schedule.map((row) => ({
        day_of_week: row.day_of_week,
        is_active: row.is_active,
        start_time: row.start_time,
        end_time: row.end_time,
        slot_duration_minutes: row.slot_duration_minutes,
      }))

      await api.put(`/doctors/${doctorId}/availability`, { availability })
      toast.success('Weekly schedule saved successfully')
    } catch {
      toast.error('Failed to save schedule')
    } finally {
      setSaving(false)
    }
  }

  const handleAddBlockedDate = async () => {
    if (!newBlockDate) {
      toast.error('Please select a date to block')
      return
    }
    if (!newBlockReason.trim()) {
      toast.error('Please provide a reason for blocking this date')
      return
    }
    if (!doctorId) {
      toast.error('Doctor profile not found')
      return
    }

    try {
      setAddingBlock(true)
      const dateStr = format(newBlockDate, 'yyyy-MM-dd')
      await api.post(`/doctors/${doctorId}/blocked-dates`, {
        date: dateStr,
        reason: newBlockReason.trim(),
      })
      setBlockedDates((prev) => [
        ...prev,
        { date: dateStr, reason: newBlockReason.trim() },
      ])
      setNewBlockDate(undefined)
      setNewBlockReason('')
      toast.success('Date blocked successfully')
    } catch {
      toast.error('Failed to block date')
    } finally {
      setAddingBlock(false)
    }
  }

  const handleRemoveBlockedDate = (index: number) => {
    setBlockedDates((prev) => prev.filter((_, i) => i !== index))
    toast.success('Blocked date removed')
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-12 w-48" />
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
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
              Availability Manager
            </h1>
            <p className="text-sm text-gray-500">
              Set your weekly schedule and block specific dates
            </p>
          </div>
        </div>

        {/* Weekly Schedule */}
        <Card className="bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5 text-teal-600" />
                  Weekly Schedule
                </CardTitle>
                <CardDescription>
                  Configure your availability for each day of the week
                </CardDescription>
              </div>
              <Button
                className="gap-2 bg-teal-600 hover:bg-teal-700"
                onClick={handleSaveSchedule}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Schedule
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Table Header */}
              <div className="hidden items-center gap-4 rounded-lg bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 sm:grid sm:grid-cols-[140px_60px_1fr_1fr_120px]">
                <span>Day</span>
                <span>Active</span>
                <span>Start Time</span>
                <span>End Time</span>
                <span>Slot Duration</span>
              </div>

              {DAYS_OF_WEEK.map((day) => {
                const row = schedule.find(
                  (s) => s.day_of_week === day.value
                )!
                return (
                  <div
                    key={day.value}
                    className={`grid items-center gap-4 rounded-lg border p-4 transition-colors sm:grid-cols-[140px_60px_1fr_1fr_120px] ${
                      row.is_active
                        ? 'border-teal-100 bg-white'
                        : 'border-gray-100 bg-gray-50 opacity-60'
                    }`}
                  >
                    <span className="font-medium text-gray-800">
                      {day.label}
                    </span>

                    <div>
                      <Switch
                        checked={row.is_active}
                        onCheckedChange={(checked) =>
                          updateScheduleRow(day.value, {
                            is_active: checked,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-gray-400 sm:hidden">
                        Start
                      </Label>
                      <Input
                        type="time"
                        value={row.start_time}
                        onChange={(e) =>
                          updateScheduleRow(day.value, {
                            start_time: e.target.value,
                          })
                        }
                        disabled={!row.is_active}
                        className="h-8"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-gray-400 sm:hidden">
                        End
                      </Label>
                      <Input
                        type="time"
                        value={row.end_time}
                        onChange={(e) =>
                          updateScheduleRow(day.value, {
                            end_time: e.target.value,
                          })
                        }
                        disabled={!row.is_active}
                        className="h-8"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-gray-400 sm:hidden">
                        Duration
                      </Label>
                      <Select
                        value={String(row.slot_duration_minutes)}
                        onValueChange={(val) =>
                          updateScheduleRow(day.value, {
                            slot_duration_minutes: Number(val),
                          })
                        }
                        disabled={!row.is_active}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SLOT_DURATIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Block Specific Dates */}
        <Card className="bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Ban className="h-5 w-5 text-red-500" />
              Block Specific Dates
            </CardTitle>
            <CardDescription>
              Block dates when you are unavailable (holidays, personal days,
              etc.)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add Block Form */}
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/50 p-4 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-gray-500">Date</Label>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        variant="outline"
                        className="w-full justify-start gap-2 bg-white text-left font-normal"
                      />
                    }
                  >
                    <CalendarIcon className="h-4 w-4 text-gray-400" />
                    {newBlockDate
                      ? format(newBlockDate, 'MMM dd, yyyy')
                      : 'Select a date'}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={newBlockDate}
                      onSelect={setNewBlockDate}
                      disabled={(date) => date < new Date()}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex-1 space-y-1">
                <Label className="text-xs text-gray-500">Reason</Label>
                <Input
                  placeholder="e.g., Personal leave, Conference"
                  value={newBlockReason}
                  onChange={(e) => setNewBlockReason(e.target.value)}
                  className="bg-white"
                />
              </div>

              <Button
                className="gap-1 bg-red-500 text-white hover:bg-red-600"
                onClick={handleAddBlockedDate}
                disabled={addingBlock}
              >
                {addingBlock ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Block Date
                  </>
                )}
              </Button>
            </div>

            {/* Blocked Dates List */}
            {blockedDates.length === 0 ? (
              <div className="py-6 text-center text-sm text-gray-400">
                <CalendarIcon className="mx-auto mb-2 h-8 w-8" />
                <p>No blocked dates. All scheduled days are available.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {blockedDates.map((blocked, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg border border-red-100 bg-red-50/50 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-500">
                        <Ban className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {format(parseISO(blocked.date), 'EEEE, MMMM dd, yyyy')}
                        </p>
                        <p className="text-xs text-gray-500">
                          {blocked.reason}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-red-400 hover:bg-red-100 hover:text-red-600"
                      onClick={() => handleRemoveBlockedDate(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  )
}

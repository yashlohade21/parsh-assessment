/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState, useCallback } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  FileText,
  ChevronDown,
  ChevronUp,
  Search,
  Calendar,
  Stethoscope,
  Paperclip,
  ClipboardList,
  NotebookPen,
  History,
  Loader2,
  User,
} from 'lucide-react'

import api from '@/lib/api'
import { normalizeMedicalRecords } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { MedicalRecord, MedicalRecordVersion } from '@/types'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

function RecordsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full max-w-sm" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  )
}

function VersionHistoryPanel({ recordId }: { recordId: string }) {
  const [versions, setVersions] = useState<MedicalRecordVersion[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchVersions() {
      try {
        const { data } = await api.get(`/medical-records/${recordId}/versions`)
        setVersions(data.versions || [])
      } catch {
        toast.error('Failed to load version history')
      } finally {
        setLoading(false)
      }
    }
    fetchVersions()
  }, [recordId])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Loading history...</span>
      </div>
    )
  }

  if (versions.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 text-center">
        <History className="mx-auto mb-1 h-5 w-5 text-gray-400" />
        <p className="text-sm text-muted-foreground">
          No previous versions. This record has not been edited.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {versions.map((version) => (
        <div
          key={version.id}
          className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3"
        >
          {/* Version header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-mono">
                v{version.version_number}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {format(parseISO(version.created_at), 'MMM d, yyyy h:mm a')}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <User className="h-3 w-3" />
              {version.editor?.full_name || 'Unknown'}
            </div>
          </div>

          {/* Version content */}
          <div className="space-y-2 pl-1">
            {version.diagnosis && (
              <div>
                <p className="text-xs font-medium text-gray-500">Diagnosis</p>
                <p className="text-sm text-muted-foreground">{version.diagnosis}</p>
              </div>
            )}
            {version.treatment_plan && (
              <div>
                <p className="text-xs font-medium text-gray-500">Treatment Plan</p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {version.treatment_plan}
                </p>
              </div>
            )}
            {version.notes && (
              <div>
                <p className="text-xs font-medium text-gray-500">Notes</p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {version.notes}
                </p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function MedicalRecordsPage() {
  const { isLoading: authLoading } = useAuth()
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [versionOpenIds, setVersionOpenIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function fetchRecords() {
      try {
        const { data } = await api.get('/medical-records')
        setRecords(normalizeMedicalRecords(data.records || []))
      } catch {
        toast.error('Failed to load medical records')
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      fetchRecords()
    }
  }, [authLoading])

  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
        // Also close version panel when collapsing the record
        setVersionOpenIds((vPrev) => {
          const vNext = new Set(vPrev)
          vNext.delete(id)
          return vNext
        })
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const toggleVersions = useCallback((id: string) => {
    setVersionOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const filteredRecords = records.filter((record) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const doctorName = (record.doctor?.full_name || '').toLowerCase()
    const dateStr = format(parseISO(record.created_at), 'MMM d, yyyy').toLowerCase()
    const diagnosis = (record.diagnosis || '').toLowerCase()
    return (
      doctorName.includes(q) ||
      dateStr.includes(q) ||
      diagnosis.includes(q)
    )
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Medical Records</h1>
        <p className="text-muted-foreground mt-1">
          View your diagnosis, treatment plans, and clinical notes.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by doctor name, date, or diagnosis..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <RecordsSkeleton />
      ) : filteredRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-1">
            {search ? 'No matching records' : 'No medical records yet'}
          </h3>
          <p className="text-muted-foreground">
            {search
              ? 'Try a different search term.'
              : 'Your medical records will appear here after your appointments.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRecords.map((record) => {
            const isExpanded = expandedIds.has(record.id)
            const isVersionOpen = versionOpenIds.has(record.id)
            return (
              <Card
                key={record.id}
                className="transition-all hover:ring-1 hover:ring-teal-200"
              >
                <button
                  className="w-full text-left"
                  onClick={() => toggleExpanded(record.id)}
                >
                  <CardHeader className="pb-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-teal-50 p-2 text-teal-600">
                          <Stethoscope className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {record.doctor?.title} {record.doctor?.full_name || 'Doctor'}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(parseISO(record.created_at), 'MMM d, yyyy')}
                            </span>
                            {record.updated_at && record.updated_at !== record.created_at && (
                              <span className="text-xs text-amber-600">
                                (edited)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-muted-foreground">
                        {isExpanded ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </div>
                    </div>
                  </CardHeader>
                </button>

                {isExpanded && (
                  <CardContent className="pt-4 space-y-4">
                    <div className="rounded-lg border p-4 space-y-4">
                      {/* Diagnosis */}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <ClipboardList className="h-4 w-4 text-teal-600" />
                          <h4 className="text-sm font-semibold text-foreground">
                            Diagnosis
                          </h4>
                        </div>
                        <p className="text-sm text-muted-foreground pl-6">
                          {record.diagnosis || 'No diagnosis recorded.'}
                        </p>
                      </div>

                      {/* Treatment Plan */}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <h4 className="text-sm font-semibold text-foreground">
                            Treatment Plan
                          </h4>
                        </div>
                        <p className="text-sm text-muted-foreground pl-6 whitespace-pre-wrap">
                          {record.treatment_plan || 'No treatment plan recorded.'}
                        </p>
                      </div>

                      {/* Notes */}
                      {record.notes && (
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <NotebookPen className="h-4 w-4 text-purple-600" />
                            <h4 className="text-sm font-semibold text-foreground">
                              Notes
                            </h4>
                          </div>
                          <p className="text-sm text-muted-foreground pl-6 whitespace-pre-wrap">
                            {record.notes}
                          </p>
                        </div>
                      )}

                      {/* Attachments */}
                      {record.attachments && record.attachments.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Paperclip className="h-4 w-4 text-orange-600" />
                            <h4 className="text-sm font-semibold text-foreground">
                              Attachments
                            </h4>
                          </div>
                          <div className="pl-6 space-y-1">
                            {(record.attachments as Record<string, string>[]).map((attachment, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 text-sm"
                              >
                                <Paperclip className="h-3 w-3 text-muted-foreground" />
                                {attachment.url ? (
                                  <a
                                    href={attachment.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-teal-600 hover:underline"
                                  >
                                    {attachment.name || `Attachment ${idx + 1}`}
                                  </a>
                                ) : (
                                  <span className="text-muted-foreground">
                                    {attachment.name || `Attachment ${idx + 1}`}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Version History Toggle */}
                    <div className="border-t pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-2 text-muted-foreground hover:text-foreground"
                        onClick={() => toggleVersions(record.id)}
                      >
                        <History className="h-4 w-4" />
                        {isVersionOpen ? 'Hide' : 'Show'} Version History
                        {isVersionOpen ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </Button>

                      {isVersionOpen && (
                        <div className="mt-3">
                          <VersionHistoryPanel recordId={record.id} />
                        </div>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import {
  Pill,
  Calendar,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
} from 'lucide-react'

import api from '@/lib/api'
import { normalizePrescriptions } from '@/lib/normalize'
import { useAuth } from '@/hooks/use-auth'
import type { Prescription, Medication } from '@/types'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'

function PrescriptionsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-48 rounded-xl" />
      ))}
    </div>
  )
}

function MedicationsTable({ medications }: { medications: Medication[] }) {
  return (
    <div className="rounded-lg border mt-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Medication</TableHead>
            <TableHead>Dosage</TableHead>
            <TableHead className="hidden sm:table-cell">Frequency</TableHead>
            <TableHead className="hidden sm:table-cell">Duration</TableHead>
            <TableHead className="hidden md:table-cell">Instructions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {medications.map((med, idx) => (
            <TableRow key={idx}>
              <TableCell className="font-medium">{med.name}</TableCell>
              <TableCell>{med.dosage}</TableCell>
              <TableCell className="hidden sm:table-cell">{med.frequency}</TableCell>
              <TableCell className="hidden sm:table-cell">{med.duration}</TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground max-w-[200px] truncate">
                {med.instructions || (med as unknown as Record<string, string>).notes || '-'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default function PrescriptionsPage() {
  const { isLoading: authLoading } = useAuth()
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [loading, setLoading] = useState(true)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  async function handleDownloadPDF(prescriptionId: string) {
    try {
      setDownloadingId(prescriptionId)
      const response = await api.get(`/prescriptions/${prescriptionId}/pdf`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `prescription-${prescriptionId.slice(0, 8)}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download prescription PDF')
    } finally {
      setDownloadingId(null)
    }
  }

  useEffect(() => {
    async function fetchPrescriptions() {
      try {
        const { data } = await api.get('/prescriptions')
        setPrescriptions(normalizePrescriptions(data.prescriptions || []))
      } catch {
        toast.error('Failed to load prescriptions')
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      fetchPrescriptions()
    }
  }, [authLoading])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Prescriptions</h1>
        <p className="text-muted-foreground mt-1">
          View your prescriptions and medication details.
        </p>
      </div>

      {loading ? (
        <PrescriptionsSkeleton />
      ) : prescriptions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Pill className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-1">
            No prescriptions yet
          </h3>
          <p className="text-muted-foreground">
            Your prescriptions will appear here after your doctor issues them.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <Card
              key={rx.id}
              className="transition-all hover:ring-1 hover:ring-teal-200"
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-purple-50 p-2 text-purple-600">
                      <Pill className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                          {rx.doctor?.title} {rx.doctor?.full_name || 'Doctor'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(rx.created_at), 'MMM d, yyyy')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Status Badge */}
                    {rx.is_released ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Released
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    )}

                    {/* Download PDF Button */}
                    {rx.is_released && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 text-xs"
                        disabled={downloadingId === rx.id}
                        onClick={() => handleDownloadPDF(rx.id)}
                      >
                        <Download className="h-3 w-3" />
                        {downloadingId === rx.id ? 'Downloading...' : 'PDF'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                {rx.is_released ? (
                  <>
                    {rx.medications && rx.medications.length > 0 ? (
                      <MedicationsTable medications={rx.medications} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No medications listed in this prescription.
                      </p>
                    )}

                    {rx.notes && (
                      <div className="mt-3 rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-medium text-foreground mb-1">
                          Doctor Notes
                        </p>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {rx.notes}
                        </p>
                      </div>
                    )}

                    {rx.released_at && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Released on {format(parseISO(rx.released_at), 'MMM d, yyyy \'at\' h:mm a')}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-3 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                    <AlertCircle className="h-5 w-5 text-yellow-600 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">
                        Pending release by doctor
                      </p>
                      <p className="text-xs text-yellow-700 mt-0.5">
                        This prescription has not been released yet. Medication details
                        will be visible once the doctor releases it.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Star, BriefcaseMedical, IndianRupee } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useBookingStore } from '@/stores/booking-store'
import { Doctor } from '@/types'
import api from '@/lib/api'
import { normalizeDoctors } from '@/lib/normalize'
import { cn } from '@/lib/utils'

export function SelectDoctor() {
  const { department, setDoctor, setStep, doctor: selectedDoctor } = useBookingStore()
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!department) return

    const fetchDoctors = async () => {
      try {
        setIsLoading(true)
        const { data } = await api.get('/doctors', {
          params: { department: department.slug },
        })
        setDoctors(normalizeDoctors(data.doctors || []))
      } catch {
        setError('Failed to load doctors. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchDoctors()
  }, [department])

  const handleSelect = (doc: Doctor) => {
    setDoctor(doc)
    setStep(3)
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-destructive">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 text-sm text-teal-600 underline hover:text-teal-700"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep(1)}
          className="mt-0.5 shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Select a Doctor
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Showing doctors in{' '}
            <span className="font-medium text-teal-600">
              {department?.name}
            </span>
          </p>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border p-5">
              <div className="flex gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Doctor cards */}
      {!isLoading && (
        <div className="grid gap-4">
          {doctors.map((doc) => (
            <button
              key={doc.id}
              onClick={() => handleSelect(doc)}
              className={cn(
                'group flex w-full items-start gap-4 rounded-xl border p-5 text-left transition-all hover:border-teal-300 hover:shadow-md',
                selectedDoctor?.id === doc.id &&
                  'border-teal-500 bg-teal-50/50 ring-1 ring-teal-500 dark:bg-teal-950/30'
              )}
            >
              {/* Doctor avatar placeholder */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300">
                <span className="text-lg font-semibold">
                  {doc.full_name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-foreground">
                    {doc.title} {doc.full_name}
                  </h3>
                  <Badge variant="secondary" className="text-xs">
                    {doc.specialization}
                  </Badge>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <BriefcaseMedical className="h-3.5 w-3.5" />
                    {doc.experience_years} yr{doc.experience_years !== 1 ? 's' : ''} experience
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {doc.rating.toFixed(1)} ({doc.total_ratings})
                  </span>
                  <span className="flex items-center gap-1">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {doc.consultation_fee}
                  </span>
                </div>

                {doc.bio && (
                  <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                    {doc.bio}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No doctors */}
      {!isLoading && doctors.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-muted-foreground">
            No doctors available in this department right now.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => setStep(1)}
          >
            Choose a different department
          </Button>
        </div>
      )}
    </div>
  )
}

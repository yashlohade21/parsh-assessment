/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { Search, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useBookingStore } from '@/stores/booking-store'
import { Department } from '@/types'
import api from '@/lib/api'
import { cn } from '@/lib/utils'

export function SelectDepartment() {
  const { setDepartment, setStep, department } = useBookingStore()
  const [departments, setDepartments] = useState<Department[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setIsLoading(true)
        const { data } = await api.get('/departments')
        setDepartments(data.departments)
      } catch {
        setError('Failed to load departments. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchDepartments()
  }, [])

  const filtered = departments.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.description.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelect = (dept: Department) => {
    setDepartment(dept)
    setStep(2)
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
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          Select a Department
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose the specialization area for your appointment.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search departments..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Loading skeletons */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border p-5">
              <Skeleton className="mb-3 h-5 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-1 h-4 w-3/4" />
            </div>
          ))}
        </div>
      )}

      {/* Departments grid */}
      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((dept) => (
            <button
              key={dept.id}
              onClick={() => handleSelect(dept)}
              className={cn(
                'group relative flex flex-col rounded-xl border p-5 text-left transition-all hover:border-teal-300 hover:shadow-md',
                department?.id === dept.id &&
                  'border-teal-500 bg-teal-50/50 ring-1 ring-teal-500 dark:bg-teal-950/30'
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">
                    {dept.name}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {dept.description}
                  </p>
                </div>
                <ChevronRight className="ml-2 mt-0.5 h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-teal-500" />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No results */}
      {!isLoading && filtered.length === 0 && departments.length > 0 && (
        <div className="py-8 text-center text-sm text-muted-foreground">
          No departments match your search. Try a different term.
        </div>
      )}
    </div>
  )
}

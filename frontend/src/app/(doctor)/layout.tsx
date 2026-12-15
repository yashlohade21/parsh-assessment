/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  FilePlus,
  Pill,
  Clock,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { Sidebar, type SidebarItem } from '@/components/layout/sidebar'

const sidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/doctor/appointments', icon: Calendar },
  { label: 'Write Record', href: '/doctor/records/new', icon: FilePlus },
  { label: 'Write Prescription', href: '/doctor/prescriptions/new', icon: Pill },
  { label: 'Availability', href: '/doctor/availability', icon: Clock },
]

export default function DoctorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    } else if (!isLoading && user && user.role !== 'doctor') {
      router.push(`/${user.role === 'admin' ? 'admin' : 'patient'}`)
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!user || user.role !== 'doctor') {
    return null
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar role="doctor" items={sidebarItems} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}

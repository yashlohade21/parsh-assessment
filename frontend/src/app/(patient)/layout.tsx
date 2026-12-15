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
  FileText,
  Pill,
  User,
  Users,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { Sidebar, type SidebarItem } from '@/components/layout/sidebar'

const sidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/patient', icon: LayoutDashboard },
  { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
  { label: 'Medical Records', href: '/patient/records', icon: FileText },
  { label: 'Prescriptions', href: '/patient/prescriptions', icon: Pill },
  { label: 'Family', href: '/patient/family', icon: Users },
  { label: 'Profile', href: '/patient/profile', icon: User },
]

export default function PatientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    } else if (!isLoading && user && user.role !== 'patient') {
      router.push(`/${user.role}`)
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!user || user.role !== 'patient') {
    return null
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar role="patient" items={sidebarItems} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}

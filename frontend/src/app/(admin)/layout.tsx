/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Building2,
  Calendar,
  Package,
  BarChart3,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { Sidebar, type SidebarItem } from '@/components/layout/sidebar'

const sidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Doctors', href: '/admin/doctors', icon: Stethoscope },
  { label: 'Departments', href: '/admin/departments', icon: Building2 },
  { label: 'Appointments', href: '/admin/appointments', icon: Calendar },
  { label: 'Bundles', href: '/admin/bundles', icon: Package },
  { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    } else if (!isLoading && user && user.role !== 'admin') {
      router.push(`/${user.role === 'doctor' ? 'doctor' : 'patient'}`)
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!user || user.role !== 'admin') {
    return null
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar role="admin" items={sidebarItems} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}

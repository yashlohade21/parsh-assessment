/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import Link from 'next/link'
import { Activity } from 'lucide-react'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <Activity className="h-8 w-8 text-primary" />
        <span className="text-2xl font-bold tracking-tight">PT Clinic</span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}

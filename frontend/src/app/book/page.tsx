/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useBookingStore } from '@/stores/booking-store'
import { BookingStepper } from '@/components/booking/booking-stepper'
import { SelectDepartment } from '@/components/booking/select-department'
import { SelectDoctor } from '@/components/booking/select-doctor'
import { SelectDate } from '@/components/booking/select-date'
import { SelectTime } from '@/components/booking/select-time'
import { ConfirmBooking } from '@/components/booking/confirm-booking'
import { PaymentStep } from '@/components/booking/payment-step'

export default function BookPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { step, doctor, reset } = useBookingStore()

  // Reset booking state when component mounts — but skip if prefilled (rebook flow)
  useEffect(() => {
    if (!doctor) {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push(`/login?returnUrl=${encodeURIComponent('/book')}`)
    }
  }, [isLoading, user, router])

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Don't render anything if not authenticated (will redirect)
  if (!user) {
    return null
  }

  const renderStep = () => {
    switch (step) {
      case 1:
        return <SelectDepartment />
      case 2:
        return <SelectDoctor />
      case 3:
        return <SelectDate />
      case 4:
        return <SelectTime />
      case 5:
        return <ConfirmBooking />
      case 6:
        return <PaymentStep />
      default:
        return <SelectDepartment />
    }
  }

  return (
    <div>
      <BookingStepper />
      {renderStep()}
    </div>
  )
}

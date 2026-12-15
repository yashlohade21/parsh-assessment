/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'
import {
  Loader2,
  CheckCircle2,
  IndianRupee,
  CreditCard,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { stripePromise } from '@/lib/stripe'
import { useBookingStore } from '@/stores/booking-store'
import api from '@/lib/api'

function PaymentForm({
  appointmentId,
  fees,
  paymentIntentId,
}: {
  appointmentId: string
  fees: number
  paymentIntentId: string
}) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const { reset } = useBookingStore()
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!stripe || !elements) return

    setIsProcessing(true)

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      })

      if (error) {
        toast.error(error.message || 'Payment failed. Please try again.')
        setIsProcessing(false)
        return
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm on our backend
        await api.post('/payments/confirm', {
          payment_intent_id: paymentIntentId,
        })

        setIsSuccess(true)
        toast.success('Payment successful!')

        // Redirect after a short delay
        setTimeout(() => {
          reset()
          router.push('/patient/appointments')
        }, 2000)
      }
    } catch (err: unknown) {
      const message =
        (err as Record<string, Record<string, Record<string, string>>>)
          ?.response?.data?.message || 'Payment confirmation failed.'
      toast.error(message)
    } finally {
      setIsProcessing(false)
    }
  }

  const handlePayLater = () => {
    toast.info('You can pay later from your appointments page.')
    reset()
    router.push('/patient/appointments')
  }

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
          <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
        </div>
        <h3 className="text-xl font-semibold">Payment Successful!</h3>
        <p className="text-sm text-muted-foreground">
          Your appointment has been confirmed and paid. Redirecting...
        </p>
        <Loader2 className="h-5 w-5 animate-spin text-teal-500" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Amount summary */}
      <div className="rounded-lg border bg-muted/30 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Amount to Pay</span>
          <span className="flex items-center text-2xl font-bold text-foreground">
            <IndianRupee className="h-5 w-5" />
            {fees.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Stripe Payment Element */}
      <div className="rounded-lg border p-4">
        <PaymentElement
          options={{
            layout: 'tabs',
          }}
        />
      </div>

      {/* Pay button */}
      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full bg-teal-600 py-5 text-base font-semibold text-white hover:bg-teal-700"
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Processing Payment...
          </>
        ) : (
          <>
            <CreditCard className="mr-2 h-5 w-5" />
            Pay INR {fees.toFixed(2)}
          </>
        )}
      </Button>

      {/* Pay Later option */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handlePayLater}
        disabled={isProcessing}
        className="w-full"
        size="lg"
      >
        <Clock className="mr-2 h-4 w-4" />
        Skip Payment (Pay Later at Clinic)
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Your payment is securely processed by Stripe. You can also pay at the
        clinic during your visit.
      </p>
    </form>
  )
}

export function PaymentStep() {
  const { appointmentId, appointmentFees } = useBookingStore()
  const router = useRouter()
  const { reset } = useBookingStore()
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!appointmentId) {
      return
    }

    const createIntent = async () => {
      try {
        setIsLoading(true)
        const { data } = await api.post('/payments/create-intent', {
          appointment_id: appointmentId,
        })
        setClientSecret(data.clientSecret)
        setPaymentIntentId(data.paymentIntentId)
      } catch (err: unknown) {
        const message =
          (err as Record<string, Record<string, Record<string, string>>>)
            ?.response?.data?.message || 'Failed to initialize payment.'
        setError(message)
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    createIntent()
  }, [appointmentId])

  if (!appointmentId) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <p className="text-muted-foreground">No appointment found.</p>
        <Button onClick={() => { reset(); router.push('/book') }}>
          <ArrowRight className="mr-2 h-4 w-4" />
          Start New Booking
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-12">
        <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
        <p className="text-sm text-muted-foreground">
          Initializing payment...
        </p>
      </div>
    )
  }

  if (error || !clientSecret || !paymentIntentId) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <p className="text-sm text-red-500">{error || 'Failed to load payment form.'}</p>
        <Button
          variant="outline"
          onClick={() => {
            reset()
            router.push('/patient/appointments')
          }}
        >
          Go to Appointments
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          Complete Payment
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your payment details to confirm the appointment.
        </p>
      </div>

      <Elements
        stripe={stripePromise}
        options={{
          clientSecret,
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: '#0d9488',
              borderRadius: '8px',
            },
          },
        }}
      >
        <PaymentForm
          appointmentId={appointmentId}
          fees={appointmentFees}
          paymentIntentId={paymentIntentId}
        />
      </Elements>
    </div>
  )
}

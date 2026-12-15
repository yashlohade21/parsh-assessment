/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { stripe } from '../lib/stripe';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const createIntentSchema = z.object({
  appointment_id: z.string().uuid(),
});

const confirmPaymentSchema = z.object({
  payment_intent_id: z.string(),
});

export async function createPaymentIntent(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createIntentSchema.parse(req.body);
    const userId = req.user!.id;

    // Look up the appointment
    const { data: appointment, error } = await supabase
      .from('appointments')
      .select('id, fees, patient_id, payment_status')
      .eq('id', body.appointment_id)
      .single();

    if (error || !appointment) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    // Ensure the requesting user is the patient
    if (appointment.patient_id !== userId) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    // Check if already paid
    if (appointment.payment_status === 'paid') {
      next({ status: 400, message: 'Appointment is already paid' });
      return;
    }

    // If fees are 0 (bundle covered), no payment needed
    if (appointment.fees === 0) {
      next({ status: 400, message: 'No payment required for this appointment' });
      return;
    }

    // Create Stripe PaymentIntent (amount in smallest currency unit, i.e. paise for INR)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(appointment.fees * 100),
      currency: 'inr',
      metadata: {
        appointment_id: appointment.id,
        patient_id: appointment.patient_id,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: appointment.fees,
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmPayment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = confirmPaymentSchema.parse(req.body);
    const userId = req.user!.id;

    // Verify the payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(body.payment_intent_id);

    if (paymentIntent.status !== 'succeeded') {
      next({ status: 400, message: `Payment not completed. Status: ${paymentIntent.status}` });
      return;
    }

    const appointmentId = paymentIntent.metadata.appointment_id;

    if (!appointmentId) {
      next({ status: 400, message: 'No appointment linked to this payment' });
      return;
    }

    // Verify ownership
    const { data: appointment, error: fetchError } = await supabase
      .from('appointments')
      .select('id, patient_id')
      .eq('id', appointmentId)
      .single();

    if (fetchError || !appointment) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    if (appointment.patient_id !== userId) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    // Update appointment payment status
    const { data: updated, error: updateError } = await supabase
      .from('appointments')
      .update({
        payment_status: 'paid',
        updated_at: new Date().toISOString(),
      })
      .eq('id', appointmentId)
      .select()
      .single();

    if (updateError) {
      next({ status: 500, message: updateError.message });
      return;
    }

    // Create notification
    await supabase.from('notifications').insert({
      user_id: userId,
      title: 'Payment Successful',
      message: `Your payment of INR ${(paymentIntent.amount / 100).toFixed(2)} has been received.`,
      type: 'appointment',
      link: `/appointments/${appointmentId}`,
    });

    res.json({ appointment: updated });
  } catch (err) {
    next(err);
  }
}

export async function handleWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // If no webhook secret configured, acknowledge but skip processing
  if (!webhookSecret) {
    console.warn('STRIPE_WEBHOOK_SECRET not configured, skipping webhook verification');
    res.json({ received: true });
    return;
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Webhook signature verification failed:', message);
    res.status(400).json({ error: `Webhook Error: ${message}` });
    return;
  }

  // Handle the event
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const appointmentId = paymentIntent.metadata?.appointment_id;

    if (appointmentId) {
      const { error } = await supabase
        .from('appointments')
        .update({
          payment_status: 'paid',
          updated_at: new Date().toISOString(),
        })
        .eq('id', appointmentId);

      if (error) {
        console.error('Failed to update appointment payment status via webhook:', error.message);
      } else {
        console.log(`Webhook: Payment succeeded for appointment ${appointmentId}`);

        // Create notification for the patient
        const patientId = paymentIntent.metadata?.patient_id;
        if (patientId) {
          await supabase.from('notifications').insert({
            user_id: patientId,
            title: 'Payment Confirmed',
            message: `Your payment of INR ${(paymentIntent.amount / 100).toFixed(2)} has been confirmed.`,
            type: 'appointment',
            link: `/appointments/${appointmentId}`,
          });
        }
      }
    }
  }

  res.json({ received: true });
}

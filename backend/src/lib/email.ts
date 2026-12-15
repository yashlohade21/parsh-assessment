/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import nodemailer from 'nodemailer';

// In development, use ethereal (fake SMTP) that logs to console
// In production, configure real SMTP via env vars
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

// If no SMTP configured, create a test account on first send
let testAccountPromise: Promise<ReturnType<typeof nodemailer.createTransport>> | null = null;

async function getTransporter() {
  if (process.env.SMTP_USER) return transporter;

  if (!testAccountPromise) {
    testAccountPromise = nodemailer.createTestAccount().then((account) => {
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: account.user, pass: account.pass },
      });
    });
  }
  return testAccountPromise;
}

export async function sendEmail(to: string, subject: string, html: string) {
  try {
    const transport = await getTransporter();
    const info = await transport.sendMail({
      from: process.env.SMTP_FROM || '"PT Clinic" <noreply@ptclinic.com>',
      to,
      subject,
      html,
    });
    console.log('Email sent:', info.messageId);
    if (info.messageId) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) console.log('Preview URL:', previewUrl);
    }
    return info;
  } catch (err) {
    console.error('Email send failed:', err);
    // Don't throw - email failures shouldn't break the app
  }
}

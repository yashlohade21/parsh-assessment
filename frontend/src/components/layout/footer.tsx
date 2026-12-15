/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import Link from 'next/link'
import { Activity, MapPin, Phone, Mail, Clock } from 'lucide-react'

const quickLinks = [
  { label: 'Departments', href: '/departments' },
  { label: 'Doctors', href: '/doctors' },
  { label: 'Book Appointment', href: '/book' },
  { label: 'About Us', href: '/about' },
]

const hours = [
  { days: 'Monday - Friday', time: '8:00 AM - 8:00 PM' },
  { days: 'Saturday', time: '9:00 AM - 5:00 PM' },
  { days: 'Sunday', time: '10:00 AM - 2:00 PM' },
]

export function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Clinic Info */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <span className="text-lg font-bold">PT Clinic</span>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              Multi-specialty physiotherapy clinic providing expert care for
              pain management, rehabilitation, and wellness.
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>123 Health Avenue, Medical District, City 400001</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <span>contact@ptclinic.com</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">
              Quick Links
            </h3>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Operating Hours */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">
              Operating Hours
            </h3>
            <ul className="space-y-2">
              {hours.map((h) => (
                <li key={h.days} className="flex items-start gap-2 text-sm">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{h.days}</p>
                    <p className="text-muted-foreground">{h.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Emergency */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">
              Emergency
            </h3>
            <p className="mb-2 text-sm text-muted-foreground">
              For urgent physiotherapy consultations, call our emergency line:
            </p>
            <p className="text-lg font-bold text-primary">+91 98765 43211</p>
            <p className="mt-4 text-xs text-muted-foreground">
              Available 24/7 for existing patients.
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-10 border-t pt-6 text-center">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} PT Clinic. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

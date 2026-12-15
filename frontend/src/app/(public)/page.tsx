/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Users,
  Building2,
  Heart,
  Star,
  ArrowRight,
  Activity,
  CheckCircle,
  Quote,
  Phone,
  ChevronRight,
} from 'lucide-react';
import api from '@/lib/api';
import { normalizeDoctors } from '@/lib/normalize';
import type { Department, Doctor } from '@/types';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const duration = 2000;
          const steps = 60;
          const increment = target / steps;
          let current = 0;
          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              setCount(target);
              clearInterval(timer);
            } else {
              setCount(Math.floor(current));
            }
          }, duration / steps);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div ref={ref} className="text-4xl font-bold text-teal-600">
      {count}
      {suffix}
    </div>
  );
}

const DEPARTMENT_ICONS: Record<string, React.ReactNode> = {
  default: <Activity className="size-8 text-teal-600" />,
};

const TESTIMONIALS = [
  {
    quote:
      'After my knee surgery, the rehabilitation program here was exceptional. The therapists were knowledgeable and genuinely cared about my recovery.',
    name: 'Rajesh Sharma',
    rating: 5,
  },
  {
    quote:
      'I suffered from chronic back pain for years. The team here designed a personalized treatment plan that finally gave me relief. Highly recommend.',
    name: 'Priya Mehta',
    rating: 5,
  },
  {
    quote:
      'The sports injury clinic helped me get back to competitive running within 3 months. Professional, modern equipment, and results-driven approach.',
    name: 'Arun Patel',
    rating: 4,
  },
];

export default function HomePage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);

  useEffect(() => {
    api
      .get('/departments')
      .then((res) => {
        const depts = res.data.departments || res.data || [];
        setDepartments(depts.slice(0, 6));
      })
      .catch(() => {});

    api
      .get('/doctors')
      .then((res) => {
        const docs = normalizeDoctors(res.data.doctors || res.data || []);
        setDoctors(docs.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-blue-50 to-white">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute left-1/4 top-1/4 size-72 rounded-full bg-teal-200 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 size-96 rounded-full bg-blue-200 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-1.5 text-sm font-medium text-teal-700">
              <Heart className="size-4" />
              Trusted by 1500+ patients
            </div>
            <h1 className="mb-6 text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">
              Your Health,{' '}
              <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                Our Priority
              </span>
            </h1>
            <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-gray-600 sm:text-xl">
              Multi-specialty physiotherapy clinic offering expert care across 10+ departments.
              From sports rehabilitation to neurological therapy, our team of 15+ specialists
              is here to help you move better and live pain-free.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/book">
                <Button size="lg" className="h-12 gap-2 bg-teal-600 px-8 text-base text-white hover:bg-teal-700">
                  <Calendar className="size-5" />
                  Book Appointment
                </Button>
              </Link>
              <Link href="/departments">
                <Button variant="outline" size="lg" className="h-12 gap-2 px-8 text-base">
                  Our Departments
                  <ArrowRight className="size-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y border-gray-100 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {[
              { target: 15, suffix: '+', label: 'Specialists', icon: <Users className="size-6 text-teal-600" /> },
              { target: 10, suffix: '+', label: 'Departments', icon: <Building2 className="size-6 text-teal-600" /> },
              { target: 1500, suffix: '+', label: 'Patients Treated', icon: <Heart className="size-6 text-teal-600" /> },
              { target: 98, suffix: '%', label: 'Satisfaction Rate', icon: <CheckCircle className="size-6 text-teal-600" /> },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="mb-3 flex justify-center">{stat.icon}</div>
                <AnimatedCounter target={stat.target} suffix={stat.suffix} />
                <div className="mt-1 text-sm font-medium text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Departments Section */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900 sm:text-4xl">Our Departments</h2>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              Specialized care across multiple disciplines, each led by experienced physiotherapists
              dedicated to your recovery.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {departments.length > 0
              ? departments.map((dept) => (
                  <Link key={dept.id} href={`/departments/${dept.slug}`}>
                    <Card className="group h-full cursor-pointer border-gray-200 p-6 transition-all hover:border-teal-300 hover:shadow-lg">
                      <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-teal-50 transition-colors group-hover:bg-teal-100">
                        {DEPARTMENT_ICONS[dept.slug] || DEPARTMENT_ICONS.default}
                      </div>
                      <h3 className="mb-2 text-lg font-semibold text-gray-900 group-hover:text-teal-600">
                        {dept.name}
                      </h3>
                      <p className="mb-4 line-clamp-2 text-sm text-gray-500">
                        {dept.description || 'Expert physiotherapy care and rehabilitation services.'}
                      </p>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-teal-600">
                        Learn more <ChevronRight className="size-4" />
                      </span>
                    </Card>
                  </Link>
                ))
              : Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="p-6">
                    <div className="mb-4 size-12 animate-pulse rounded-lg bg-gray-200" />
                    <div className="mb-2 h-5 w-2/3 animate-pulse rounded bg-gray-200" />
                    <div className="mb-1 h-4 w-full animate-pulse rounded bg-gray-100" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
                  </Card>
                ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/departments">
              <Button variant="outline" size="lg" className="gap-2">
                View All Departments
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Doctors Section */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900 sm:text-4xl">Meet Our Doctors</h2>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              Our team of experienced physiotherapists brings expertise across a wide range of specialties.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.length > 0
              ? doctors.map((doc) => (
                  <Card key={doc.id} className="group overflow-hidden border-gray-200 transition-all hover:shadow-lg">
                    <div className="flex flex-col items-center p-6">
                      <div className="mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-blue-100 text-2xl font-bold text-teal-600">
                        {doc.full_name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <h3 className="text-center text-lg font-semibold text-gray-900">
                        {doc.title} {doc.full_name}
                      </h3>
                      <p className="mb-2 text-sm text-teal-600">{doc.specialization}</p>
                      <div className="mb-4 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`size-4 ${
                              i < Math.round(doc.rating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-sm text-gray-500">({doc.total_ratings})</span>
                      </div>
                      <Link href={`/doctors/${doc.id}`} className="w-full">
                        <Button variant="outline" size="sm" className="w-full gap-1">
                          View Profile
                          <ChevronRight className="size-4" />
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))
              : Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="p-6">
                    <div className="flex flex-col items-center">
                      <div className="mb-4 size-20 animate-pulse rounded-full bg-gray-200" />
                      <div className="mb-2 h-5 w-2/3 animate-pulse rounded bg-gray-200" />
                      <div className="mb-2 h-4 w-1/2 animate-pulse rounded bg-gray-100" />
                      <div className="mb-4 h-4 w-1/3 animate-pulse rounded bg-gray-100" />
                      <div className="h-8 w-full animate-pulse rounded bg-gray-100" />
                    </div>
                  </Card>
                ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/doctors">
              <Button variant="outline" size="lg" className="gap-2">
                View All Doctors
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="bg-gradient-to-b from-gray-50 to-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900 sm:text-4xl">What Our Patients Say</h2>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              Real stories from patients who experienced our care firsthand.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((t, idx) => (
              <Card key={idx} className="relative border-gray-200 p-6">
                <Quote className="mb-4 size-8 text-teal-200" />
                <p className="mb-6 leading-relaxed text-gray-600">&ldquo;{t.quote}&rdquo;</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{t.name}</p>
                    <p className="text-sm text-gray-500">Patient</p>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`size-4 ${
                          i < t.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-teal-600 to-blue-600 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">Ready to Start Your Recovery?</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-teal-100">
            Book an appointment with one of our specialists today and take the first step toward a pain-free life.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/book">
              <Button size="lg" className="h-12 gap-2 bg-white px-8 text-base text-teal-700 hover:bg-teal-50">
                <Calendar className="size-5" />
                Book Appointment
              </Button>
            </Link>
            <a href="tel:+911234567890">
              <Button
                variant="outline"
                size="lg"
                className="h-12 gap-2 border-2 border-white bg-transparent px-8 text-base text-white hover:bg-white/20"
              >
                <Phone className="size-5" />
                Call Us Now
              </Button>
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}

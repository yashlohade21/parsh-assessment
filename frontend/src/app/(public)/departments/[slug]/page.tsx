/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft,
  Star,
  Clock,
  IndianRupee,
  Calendar,
  Stethoscope,
  Users,
  Activity,
  ChevronRight,
} from 'lucide-react';
import api from '@/lib/api';
import { normalizeDoctors } from '@/lib/normalize';
import type { Department, Doctor } from '@/types';

export default function DepartmentDetailPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [department, setDepartment] = useState<Department | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .get(`/departments/${slug}`)
      .then((res) => {
        setDepartment(res.data.department || null);
        setDoctors(normalizeDoctors(res.data.doctors || []));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-teal-600 to-blue-600 py-16">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <Skeleton className="mx-auto mb-4 size-16 rounded-full bg-white/20" />
            <Skeleton className="mx-auto mb-4 h-10 w-64 bg-white/20" />
            <Skeleton className="mx-auto h-5 w-96 bg-white/10" />
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-6">
                <div className="flex items-start gap-4">
                  <Skeleton className="size-16 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="mb-2 h-5 w-40" />
                    <Skeleton className="mb-1 h-4 w-28" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!department) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <Activity className="mx-auto mb-4 size-16 text-gray-300" />
          <h2 className="mb-2 text-2xl font-bold text-gray-900">Department Not Found</h2>
          <p className="mb-6 text-gray-500">
            The department you are looking for does not exist or has been removed.
          </p>
          <Link href="/departments">
            <Button className="bg-teal-600 text-white hover:bg-teal-700">
              <ArrowLeft className="size-4" />
              Back to Departments
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-teal-600">Home</Link>
            <ChevronRight className="size-3" />
            <Link href="/departments" className="hover:text-teal-600">Departments</Link>
            <ChevronRight className="size-3" />
            <span className="text-gray-900">{department.name}</span>
          </div>
        </div>
      </div>

      {/* Department Hero */}
      <div className="bg-gradient-to-br from-teal-600 to-blue-600 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-white/10 p-4">
              <Activity className="size-10 text-white" />
            </div>
            <h1 className="mb-4 text-4xl font-bold text-white sm:text-5xl">{department.name}</h1>
            <p className="text-lg leading-relaxed text-teal-100">
              {department.description || 'Specialized physiotherapy care and rehabilitation services.'}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white">
              <Users className="size-4" />
              {doctors.length} {doctors.length === 1 ? 'Specialist' : 'Specialists'} Available
            </div>
          </div>
        </div>
      </div>

      {/* Doctors List */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="mb-2 text-2xl font-bold text-gray-900">
            Specialists in {department.name}
          </h2>
          <p className="text-gray-500">
            Choose a specialist and book your appointment.
          </p>
        </div>

        {doctors.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-16 text-center">
            <Stethoscope className="mx-auto mb-4 size-12 text-gray-300" />
            <h3 className="mb-2 text-lg font-semibold text-gray-900">No Doctors Available</h3>
            <p className="text-gray-500">
              There are currently no doctors listed under this department.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doc) => (
              <Card
                key={doc.id}
                className="overflow-hidden border-gray-200 transition-all hover:border-teal-300 hover:shadow-lg"
              >
                <div className="p-6">
                  <div className="mb-4 flex items-start gap-4">
                    <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-blue-100 text-xl font-bold text-teal-600">
                      {doc.full_name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-semibold text-gray-900">
                        {doc.title} {doc.full_name}
                      </h3>
                      <p className="text-sm text-teal-600">{doc.specialization}</p>
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`size-3.5 ${
                              i < Math.round(doc.rating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-xs text-gray-500">
                          {doc.rating.toFixed(1)} ({doc.total_ratings})
                        </span>
                      </div>
                    </div>
                  </div>

                  <Separator className="mb-4" />

                  <div className="mb-4 grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Clock className="size-4 text-gray-400" />
                      {doc.experience_years} yrs exp
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <IndianRupee className="size-4 text-gray-400" />
                      {doc.consultation_fee}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/doctors/${doc.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        View Profile
                      </Button>
                    </Link>
                    <Link
                      href={`/book?department=${slug}&doctor=${doc.id}`}
                      className="flex-1"
                    >
                      <Button size="sm" className="w-full bg-teal-600 text-white hover:bg-teal-700">
                        <Calendar className="size-4" />
                        Book Now
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

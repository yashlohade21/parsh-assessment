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
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowLeft,
  Star,
  Clock,
  IndianRupee,
  Calendar,
  Stethoscope,
  Award,
  ChevronRight,
  MapPin,
  FileText,
} from 'lucide-react';
import api from '@/lib/api';
import { normalizeDoctor } from '@/lib/normalize';
import type { Doctor, DoctorAvailability } from '@/types';

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

export default function DoctorDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get(`/doctors/${id}`)
      .then((res) => {
        const raw = res.data.doctor || res.data || null;
        setDoctor(raw ? normalizeDoctor(raw) : null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <Card className="p-8">
            <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
              <Skeleton className="size-32 rounded-full" />
              <div className="flex-1 space-y-3 text-center md:text-left">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </Card>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card className="p-6">
              <Skeleton className="mb-4 h-6 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
              <Skeleton className="mt-2 h-4 w-4/6" />
            </Card>
            <Card className="p-6">
              <Skeleton className="mb-4 h-6 w-20" />
              <Skeleton className="h-24 w-full" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <Stethoscope className="mx-auto mb-4 size-16 text-gray-300" />
          <h2 className="mb-2 text-2xl font-bold text-gray-900">Doctor Not Found</h2>
          <p className="mb-6 text-gray-500">
            The doctor profile you are looking for does not exist or has been removed.
          </p>
          <Link href="/doctors">
            <Button className="bg-teal-600 text-white hover:bg-teal-700">
              <ArrowLeft className="size-4" />
              Back to Doctors
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const availability = doctor.availability || [];
  const sortedAvailability = [...availability]
    .filter((a) => a.is_active)
    .sort((a, b) => a.day_of_week - b.day_of_week);

  // Group availability by day
  const groupedAvailability: Record<number, DoctorAvailability[]> = {};
  sortedAvailability.forEach((slot) => {
    if (!groupedAvailability[slot.day_of_week]) {
      groupedAvailability[slot.day_of_week] = [];
    }
    groupedAvailability[slot.day_of_week].push(slot);
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-teal-600">Home</Link>
            <ChevronRight className="size-3" />
            <Link href="/doctors" className="hover:text-teal-600">Doctors</Link>
            <ChevronRight className="size-3" />
            <span className="text-gray-900">
              {doctor.title} {doctor.full_name}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Profile Header Card */}
        <Card className="overflow-hidden border-gray-200">
          <div className="bg-gradient-to-r from-teal-600 to-blue-600 px-8 py-10">
            <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
              {/* Avatar */}
              <div className="flex size-28 shrink-0 items-center justify-center rounded-full border-4 border-white/30 bg-white/20 text-4xl font-bold text-white shadow-lg">
                {doctor.full_name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>

              {/* Info */}
              <div className="text-center md:text-left">
                <h1 className="text-3xl font-bold text-white">
                  {doctor.title} {doctor.full_name}
                </h1>
                <p className="mt-1 text-lg text-teal-100">{doctor.specialization}</p>
                {doctor.department && (
                  <Link
                    href={`/departments/${doctor.department.slug}`}
                    className="mt-1 inline-flex items-center gap-1 text-sm text-teal-200 hover:text-white"
                  >
                    <MapPin className="size-3.5" />
                    {doctor.department.name}
                  </Link>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-4 md:justify-start">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`size-5 ${
                          i < Math.round(doctor.rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-white/30'
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-sm text-teal-100">
                      {doctor.rating.toFixed(1)} ({doctor.total_ratings} reviews)
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <Badge className="border-white/20 bg-white/10 text-white">
                    <Award className="mr-1 size-3.5" />
                    {doctor.experience_years} Years Experience
                  </Badge>
                  <Badge className="border-white/20 bg-white/10 text-white">
                    <Stethoscope className="mr-1 size-3.5" />
                    {doctor.specialization}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Content Grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* Left Column - Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Bio Section */}
            {doctor.bio && (
              <Card className="border-gray-200 p-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
                  <FileText className="size-5 text-teal-600" />
                  About
                </h2>
                <p className="leading-relaxed text-gray-600">{doctor.bio}</p>
              </Card>
            )}

            {/* Availability Section */}
            <Card className="border-gray-200 p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
                <Clock className="size-5 text-teal-600" />
                Weekly Schedule
              </h2>
              {sortedAvailability.length === 0 ? (
                <div className="rounded-lg bg-gray-50 py-8 text-center">
                  <Clock className="mx-auto mb-2 size-8 text-gray-300" />
                  <p className="text-sm text-gray-500">
                    Schedule information is not available at the moment.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-32">Day</TableHead>
                        <TableHead>Time Slots</TableHead>
                        <TableHead className="text-right">Slot Duration</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {DAY_NAMES.map((dayName, dayIndex) => {
                        const daySlots = groupedAvailability[dayIndex];
                        return (
                          <TableRow key={dayIndex}>
                            <TableCell className="font-medium text-gray-900">
                              {dayName}
                            </TableCell>
                            <TableCell>
                              {daySlots ? (
                                <div className="flex flex-wrap gap-2">
                                  {daySlots.map((slot) => (
                                    <Badge
                                      key={slot.id}
                                      variant="secondary"
                                      className="bg-teal-50 text-teal-700"
                                    >
                                      {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-sm text-gray-400">Not available</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {daySlots ? (
                                <span className="text-sm text-gray-500">
                                  {daySlots[0].slot_duration_minutes} min
                                </span>
                              ) : (
                                <span className="text-sm text-gray-400">-</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Card>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Fee Card */}
            <Card className="border-gray-200 p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
                <IndianRupee className="size-5 text-teal-600" />
                Consultation Fees
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span className="text-sm text-gray-600">Consultation</span>
                  <span className="text-lg font-bold text-gray-900">
                    ₹{doctor.consultation_fee}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span className="text-sm text-gray-600">Follow-up</span>
                  <span className="text-lg font-bold text-gray-900">
                    ₹{doctor.follow_up_fee}
                  </span>
                </div>
              </div>
            </Card>

            {/* Quick Info Card */}
            <Card className="border-gray-200 p-6">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Quick Info</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50">
                    <Award className="size-4 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Experience</p>
                    <p className="text-sm font-medium text-gray-900">
                      {doctor.experience_years} Years
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50">
                    <Star className="size-4 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Rating</p>
                    <p className="text-sm font-medium text-gray-900">
                      {doctor.rating.toFixed(1)} / 5.0 ({doctor.total_ratings} reviews)
                    </p>
                  </div>
                </div>
                {doctor.department && (
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50">
                      <MapPin className="size-4 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Department</p>
                      <p className="text-sm font-medium text-gray-900">
                        {doctor.department.name}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* CTA */}
            <Link href={`/book?doctor=${doctor.id}`} className="block">
              <Button
                size="lg"
                className="h-12 w-full gap-2 bg-teal-600 text-base text-white hover:bg-teal-700"
              >
                <Calendar className="size-5" />
                Book Appointment
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

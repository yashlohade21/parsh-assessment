/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Search,
  ArrowLeft,
  Star,
  Clock,
  IndianRupee,
  Calendar,
  Stethoscope,
  ChevronDown,
  X,
} from 'lucide-react';
import api from '@/lib/api';
import { normalizeDoctors } from '@/lib/normalize';
import type { Department, Doctor } from '@/types';

type SortOption = 'rating' | 'experience' | 'fee_low' | 'fee_high';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('rating');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [docRes, deptRes] = await Promise.all([
          api.get('/doctors'),
          api.get('/departments'),
        ]);
        setDoctors(normalizeDoctors(docRes.data.doctors || docRes.data || []));
        setDepartments(deptRes.data.departments || deptRes.data || []);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    let result = [...doctors];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (d) =>
          d.full_name.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q)
      );
    }

    if (selectedDept) {
      result = result.filter((d) => d.department_id === selectedDept);
    }

    switch (sortBy) {
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'experience':
        result.sort((a, b) => b.experience_years - a.experience_years);
        break;
      case 'fee_low':
        result.sort((a, b) => a.consultation_fee - b.consultation_fee);
        break;
      case 'fee_high':
        result.sort((a, b) => b.consultation_fee - a.consultation_fee);
        break;
    }

    return result;
  }, [doctors, searchQuery, selectedDept, sortBy]);

  const activeFilterCount =
    (searchQuery ? 1 : 0) + (selectedDept ? 1 : 0) + (sortBy !== 'rating' ? 1 : 0);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDept('');
    setSortBy('rating');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-teal-600"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-teal-600 to-blue-600 py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-white/10 p-3">
            <Stethoscope className="size-8 text-white" />
          </div>
          <h1 className="mb-4 text-4xl font-bold text-white sm:text-5xl">Our Doctors</h1>
          <p className="mx-auto max-w-2xl text-lg text-teal-100">
            Find the right specialist for your needs. Our experienced physiotherapists are
            here to guide your recovery journey.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Filter Bar */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by name or specialization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 pl-10 text-base"
              />
            </div>

            {/* Department Filter */}
            <div className="relative">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white px-4 pr-10 text-sm text-gray-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 sm:w-52"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            </div>

            {/* Sort */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white px-4 pr-10 text-sm text-gray-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 sm:w-48"
              >
                <option value="rating">Sort by Rating</option>
                <option value="experience">Sort by Experience</option>
                <option value="fee_low">Fee: Low to High</option>
                <option value="fee_high">Fee: High to Low</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Active Filters */}
          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Active filters:</span>
              {searchQuery && (
                <Badge variant="secondary" className="gap-1">
                  Search: {searchQuery}
                  <button onClick={() => setSearchQuery('')}>
                    <X className="size-3" />
                  </button>
                </Badge>
              )}
              {selectedDept && (
                <Badge variant="secondary" className="gap-1">
                  {departments.find((d) => d.id === selectedDept)?.name || 'Department'}
                  <button onClick={() => setSelectedDept('')}>
                    <X className="size-3" />
                  </button>
                </Badge>
              )}
              <button
                onClick={clearFilters}
                className="text-sm text-teal-600 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Results Count */}
        {!loading && (
          <p className="mb-6 text-sm text-gray-500">
            Showing {filtered.length} {filtered.length === 1 ? 'doctor' : 'doctors'}
          </p>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-6">
                <div className="mb-4 flex items-center gap-4">
                  <Skeleton className="size-16 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="mb-3 h-px w-full" />
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 flex-1" />
                  <Skeleton className="h-8 flex-1" />
                </div>
              </Card>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* Empty State */
          <div className="rounded-xl border border-gray-200 bg-white py-20 text-center">
            <Stethoscope className="mx-auto mb-4 size-16 text-gray-300" />
            <h3 className="mb-2 text-xl font-semibold text-gray-900">No doctors found</h3>
            <p className="mb-6 text-gray-500">
              {searchQuery || selectedDept
                ? 'Try adjusting your search or filter criteria.'
                : 'No doctors are available at the moment.'}
            </p>
            {(searchQuery || selectedDept) && (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          /* Doctors Grid */
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((doc) => {
              const deptName =
                doc.department?.name ||
                departments.find((d) => d.id === doc.department_id)?.name ||
                '';

              return (
                <Card
                  key={doc.id}
                  className="overflow-hidden border-gray-200 transition-all hover:border-teal-300 hover:shadow-lg"
                >
                  <div className="p-6">
                    {/* Doctor Info */}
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
                        {deptName && (
                          <p className="text-xs text-gray-400">{deptName}</p>
                        )}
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

                    {/* Stats */}
                    <div className="mb-4 grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Clock className="size-4 text-gray-400" />
                        {doc.experience_years} yrs experience
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <IndianRupee className="size-4 text-gray-400" />
                        {doc.consultation_fee}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Link href={`/doctors/${doc.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          View Profile
                        </Button>
                      </Link>
                      <Link href={`/book?doctor=${doc.id}`} className="flex-1">
                        <Button
                          size="sm"
                          className="w-full bg-teal-600 text-white hover:bg-teal-700"
                        >
                          <Calendar className="size-4" />
                          Book Now
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

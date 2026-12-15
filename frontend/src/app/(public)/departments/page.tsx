/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Building2,
  Search,
  ArrowLeft,
  ChevronRight,
  Activity,
  Users,
} from 'lucide-react';
import api from '@/lib/api';
import type { Department } from '@/types';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/departments')
      .then((res) => {
        const depts = res.data.departments || res.data || [];
        setDepartments(depts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = departments.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.description?.toLowerCase().includes(search.toLowerCase())
  );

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
            <Building2 className="size-8 text-white" />
          </div>
          <h1 className="mb-4 text-4xl font-bold text-white sm:text-5xl">Our Departments</h1>
          <p className="mx-auto max-w-2xl text-lg text-teal-100">
            Explore our specialized departments, each equipped with modern facilities and
            led by experienced physiotherapists committed to your recovery.
          </p>
        </div>
      </div>

      {/* Search & Content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search Bar */}
        <div className="relative mb-8 mx-auto max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="text"
            placeholder="Search departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 pl-10 text-base"
          />
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-6">
                <Skeleton className="mb-4 size-12 rounded-lg" />
                <Skeleton className="mb-2 h-6 w-3/4" />
                <Skeleton className="mb-1 h-4 w-full" />
                <Skeleton className="mb-4 h-4 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </Card>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* Empty State */
          <div className="py-20 text-center">
            <Building2 className="mx-auto mb-4 size-16 text-gray-300" />
            <h3 className="mb-2 text-xl font-semibold text-gray-900">No departments found</h3>
            <p className="text-gray-500">
              {search
                ? `No departments match "${search}". Try a different search term.`
                : 'No departments are available at the moment.'}
            </p>
            {search && (
              <Button variant="outline" className="mt-4" onClick={() => setSearch('')}>
                Clear Search
              </Button>
            )}
          </div>
        ) : (
          /* Department Grid */
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((dept) => (
              <Link key={dept.id} href={`/departments/${dept.slug}`}>
                <Card className="group h-full cursor-pointer border-gray-200 p-6 transition-all hover:border-teal-300 hover:shadow-lg">
                  <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-teal-50 transition-colors group-hover:bg-teal-100">
                    <Activity className="size-6 text-teal-600" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold text-gray-900 transition-colors group-hover:text-teal-600">
                    {dept.name}
                  </h3>
                  <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-gray-500">
                    {dept.description || 'Expert physiotherapy care and rehabilitation services.'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400">
                      <Users className="size-3.5" />
                      View specialists
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-teal-600 transition-transform group-hover:translate-x-1">
                      Explore <ChevronRight className="size-4" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

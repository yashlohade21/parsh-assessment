/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, User as UserIcon, Mail, Phone, CalendarDays, Users } from 'lucide-react'

import api from '@/lib/api'
import { useAuth } from '@/hooks/use-auth'
import type { User } from '@/types'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
})

type ProfileFormValues = z.infer<typeof profileSchema>

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-6">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { isLoading: authLoading } = useAuth()
  const [profile, setProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dobOpen, setDobOpen] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      dob: '',
      gender: '',
    },
  })

  useEffect(() => {
    async function fetchProfile() {
      try {
        const { data } = await api.get('/patients/profile')
        const u = (data.profile || data.user) as User
        setProfile(u)
        reset({
          full_name: u.full_name || '',
          phone: u.phone || '',
          dob: u.dob || '',
          gender: u.gender || '',
        })
      } catch {
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      fetchProfile()
    }
  }, [authLoading, reset])

  const onSubmit = async (values: ProfileFormValues) => {
    setSaving(true)
    try {
      const { data } = await api.patch('/patients/profile', {
        full_name: values.full_name,
        phone: values.phone || null,
        dob: values.dob || null,
        gender: values.gender || null,
      })
      setProfile(data.profile || data.user || { ...profile, ...values } as User)
      toast.success('Profile updated successfully')
      reset(values)
    } catch (err: unknown) {
      toast.error((err as Record<string, Record<string, Record<string, string>>>)?.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
        <p className="text-muted-foreground mt-1">
          Manage your personal information.
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <ProfileSkeleton />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              {/* Avatar Section */}
              <div className="flex items-center gap-6">
                <Avatar size="lg" className="h-20 w-20">
                  {profile?.avatar_url ? (
                    <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                  ) : null}
                  <AvatarFallback className="text-lg bg-teal-100 text-teal-700">
                    {getInitials(profile?.full_name || 'U')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {profile?.full_name}
                  </h2>
                  <p className="text-sm text-muted-foreground">{profile?.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Member since {profile?.created_at ? format(parseISO(profile.created_at), 'MMMM yyyy') : '-'}
                  </p>
                </div>
              </div>

              <div className="border-t pt-6 space-y-5">
                {/* Full Name */}
                <div className="space-y-2">
                  <Label htmlFor="full_name" className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-teal-600" />
                    Full Name
                  </Label>
                  <Input
                    id="full_name"
                    placeholder="Enter your full name"
                    {...register('full_name')}
                    aria-invalid={!!errors.full_name}
                  />
                  {errors.full_name && (
                    <p className="text-xs text-red-500">{errors.full_name.message}</p>
                  )}
                </div>

                {/* Email (readonly) */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-teal-600" />
                    Email
                  </Label>
                  <Input
                    id="email"
                    value={profile?.email || ''}
                    disabled
                    className="bg-muted/50"
                  />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed. Contact support if needed.
                  </p>
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-teal-600" />
                    Phone
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    {...register('phone')}
                  />
                </div>

                {/* Date of Birth */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-teal-600" />
                    Date of Birth
                  </Label>
                  <Controller
                    control={control}
                    name="dob"
                    render={({ field }) => (
                      <Popover open={dobOpen} onOpenChange={setDobOpen}>
                        <PopoverTrigger
                          render={
                            <Button
                              variant="outline"
                              className="w-full justify-start text-left font-normal"
                            />
                          }
                        >
                          <CalendarDays className="h-4 w-4 mr-2 text-muted-foreground" />
                          {field.value
                            ? format(parseISO(field.value), 'PPP')
                            : 'Select your date of birth'}
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? parseISO(field.value) : undefined}
                            onSelect={(date) => {
                              if (date) {
                                field.onChange(format(date, 'yyyy-MM-dd'))
                              }
                              setDobOpen(false)
                            }}
                            captionLayout="dropdown"
                            startMonth={new Date(1920, 0)}
                            endMonth={new Date()}
                            disabled={(date) => date > new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  />
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-600" />
                    Gender
                  </Label>
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => (
                      <Select
                        value={field.value || ''}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="flex justify-end pt-4 border-t">
                <Button type="submit" disabled={saving || !isDirty}>
                  {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

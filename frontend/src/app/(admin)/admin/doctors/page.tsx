/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, MoreHorizontal, Pencil, Trash2, Power } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import api from '@/lib/api'
import { normalizeDoctors } from '@/lib/normalize'
import type { Doctor, Department, User } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const doctorSchema = z.object({
  user_id: z.string().min(1, 'Please select a user'),
  department_id: z.string().min(1, 'Please select a department'),
  title: z.string().min(1, 'Title is required'),
  specialization: z.string().min(1, 'Specialization is required'),
  bio: z.string().min(1, 'Bio is required'),
  experience_years: z.coerce.number().min(0, 'Must be 0 or more'),
  consultation_fee: z.coerce.number().min(0, 'Must be 0 or more'),
  follow_up_fee: z.coerce.number().min(0, 'Must be 0 or more'),
})

type DoctorFormValues = z.infer<typeof doctorSchema>

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [doctorUsers, setDoctorUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null)
  const [deleting, setDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DoctorFormValues>()

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [doctorsRes, deptsRes, usersRes] = await Promise.all([
        api.get('/admin/doctors'),
        api.get('/admin/departments'),
        api.get('/admin/users', { params: { role: 'doctor' } }),
      ])
      setDoctors(normalizeDoctors(doctorsRes.data.doctors || []))
      setDepartments(deptsRes.data.departments || [])
      setDoctorUsers(usersRes.data.users || [])
    } catch {
      toast.error('Failed to load doctors')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const openAddDialog = () => {
    setEditingDoctor(null)
    reset({
      user_id: '',
      department_id: '',
      title: 'Dr.',
      specialization: '',
      bio: '',
      experience_years: 0,
      consultation_fee: 0,
      follow_up_fee: 0,
    })
    setDialogOpen(true)
  }

  const openEditDialog = (doctor: Doctor) => {
    setEditingDoctor(doctor)
    reset({
      user_id: doctor.user_id,
      department_id: doctor.department_id,
      title: doctor.title,
      specialization: doctor.specialization,
      bio: doctor.bio,
      experience_years: doctor.experience_years,
      consultation_fee: doctor.consultation_fee,
      follow_up_fee: doctor.follow_up_fee,
    })
    setDialogOpen(true)
  }

  const onSubmit = async (data: DoctorFormValues) => {
    setSaving(true)
    try {
      if (editingDoctor) {
        await api.patch(`/admin/doctors/${editingDoctor.id}`, data)
        toast.success('Doctor updated successfully')
      } else {
        await api.post('/admin/doctors', data)
        toast.success('Doctor added successfully')
      }
      setDialogOpen(false)
      fetchData()
    } catch {
      toast.error(editingDoctor ? 'Failed to update doctor' : 'Failed to add doctor')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (doctor: Doctor) => {
    try {
      await api.patch(`/admin/doctors/${doctor.id}`, {
        is_active: !doctor.is_active,
      })
      toast.success(
        doctor.is_active ? 'Doctor deactivated' : 'Doctor activated'
      )
      fetchData()
    } catch {
      toast.error('Failed to update doctor status')
    }
  }

  const handleDelete = async () => {
    if (!deletingDoctor) return
    setDeleting(true)
    try {
      await api.delete(`/admin/doctors/${deletingDoctor.id}`)
      toast.success('Doctor deleted successfully')
      setDeleteDialogOpen(false)
      setDeletingDoctor(null)
      fetchData()
    } catch {
      toast.error('Failed to delete doctor')
    } finally {
      setDeleting(false)
    }
  }

  const confirmDelete = (doctor: Doctor) => {
    setDeletingDoctor(doctor)
    setDeleteDialogOpen(true)
  }

  const getDepartmentName = (id: string) => {
    return departments.find((d) => d.id === id)?.name || 'N/A'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Doctor Management</h1>
          <p className="text-muted-foreground">
            Manage clinic doctors, specializations, and fees
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Doctor
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Doctors</CardTitle>
          <CardDescription>{doctors.length} registered doctors</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : doctors.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No doctors found. Add your first doctor.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Specialization</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[60px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doctor) => (
                  <TableRow key={doctor.id}>
                    <TableCell className="font-medium">
                      {doctor.title} {doctor.full_name}
                    </TableCell>
                    <TableCell>
                      {doctor.department?.name || getDepartmentName(doctor.department_id)}
                    </TableCell>
                    <TableCell>{doctor.specialization}</TableCell>
                    <TableCell>{doctor.experience_years} yrs</TableCell>
                    <TableCell>${doctor.consultation_fee}</TableCell>
                    <TableCell>
                      {doctor.rating > 0
                        ? `${doctor.rating.toFixed(1)} (${doctor.total_ratings})`
                        : 'No ratings'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={doctor.is_active ? 'default' : 'destructive'}>
                        {doctor.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
                            <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openEditDialog(doctor)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleActive(doctor)}>
                            <Power className="mr-2 h-4 w-4" />
                            {doctor.is_active ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => confirmDelete(doctor)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Doctor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}
            </DialogTitle>
            <DialogDescription>
              {editingDoctor
                ? 'Update the doctor information below.'
                : 'Fill in the details to register a new doctor.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* User Select */}
            <div className="space-y-2">
              <Label>User Account</Label>
              <Select
                value={watch('user_id') || ''}
                onValueChange={(val) => setValue('user_id', val || '', { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {doctorUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.user_id && (
                <p className="text-xs text-destructive">{errors.user_id.message}</p>
              )}
            </div>

            {/* Department */}
            <div className="space-y-2">
              <Label>Department</Label>
              <Select
                value={watch('department_id') || ''}
                onValueChange={(val) => setValue('department_id', val || '', { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.filter((d) => d.is_active).map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.department_id && (
                <p className="text-xs text-destructive">{errors.department_id.message}</p>
              )}
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>Title</Label>
              <Select
                value={watch('title') || 'Dr.'}
                onValueChange={(val) => setValue('title', val || 'Dr.', { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select title" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dr.">Dr.</SelectItem>
                  <SelectItem value="Prof.">Prof.</SelectItem>
                  <SelectItem value="Mr.">Mr.</SelectItem>
                  <SelectItem value="Ms.">Ms.</SelectItem>
                </SelectContent>
              </Select>
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            {/* Specialization */}
            <div className="space-y-2">
              <Label htmlFor="specialization">Specialization</Label>
              <Input
                id="specialization"
                placeholder="e.g. Sports Physiotherapy"
                {...register('specialization', { required: 'Required' })}
              />
              {errors.specialization && (
                <p className="text-xs text-destructive">{errors.specialization.message}</p>
              )}
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="Brief professional biography..."
                {...register('bio', { required: 'Required' })}
              />
              {errors.bio && (
                <p className="text-xs text-destructive">{errors.bio.message}</p>
              )}
            </div>

            {/* Experience, Consultation Fee, Follow-up Fee */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="experience_years">Experience (yrs)</Label>
                <Input
                  id="experience_years"
                  type="number"
                  min={0}
                  {...register('experience_years', { valueAsNumber: true })}
                />
                {errors.experience_years && (
                  <p className="text-xs text-destructive">{errors.experience_years.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="consultation_fee">Consult Fee ($)</Label>
                <Input
                  id="consultation_fee"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register('consultation_fee', { valueAsNumber: true })}
                />
                {errors.consultation_fee && (
                  <p className="text-xs text-destructive">{errors.consultation_fee.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="follow_up_fee">Follow-up ($)</Label>
                <Input
                  id="follow_up_fee"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register('follow_up_fee', { valueAsNumber: true })}
                />
                {errors.follow_up_fee && (
                  <p className="text-xs text-destructive">{errors.follow_up_fee.message}</p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingDoctor
                  ? 'Update Doctor'
                  : 'Add Doctor'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Doctor</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deletingDoctor?.title}{' '}
              {deletingDoctor?.full_name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

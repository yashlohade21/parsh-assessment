/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import api from '@/lib/api'
import type { Department } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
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

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const departmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
  description: z.string().optional(),
  display_order: z.coerce.number().min(0),
  is_active: z.boolean(),
})

type DepartmentFormValues = z.infer<typeof departmentSchema>

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingDept, setDeletingDept] = useState<Department | null>(null)
  const [deleting, setDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DepartmentFormValues>()

  const watchName = watch('name')
  const watchIsActive = watch('is_active')

  const fetchDepartments = useCallback(async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/admin/departments')
      setDepartments(data.departments || [])
    } catch {
      toast.error('Failed to load departments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDepartments()
  }, [fetchDepartments])

  // Auto-generate slug from name
  useEffect(() => {
    if (!editingDept && watchName) {
      setValue('slug', generateSlug(watchName))
    }
  }, [watchName, editingDept, setValue])

  const openAddDialog = () => {
    setEditingDept(null)
    reset({
      name: '',
      slug: '',
      description: '',
      display_order: departments.length + 1,
      is_active: true,
    })
    setDialogOpen(true)
  }

  const openEditDialog = (dept: Department) => {
    setEditingDept(dept)
    reset({
      name: dept.name,
      slug: dept.slug,
      description: dept.description || '',
      display_order: dept.display_order,
      is_active: dept.is_active,
    })
    setDialogOpen(true)
  }

  const onSubmit = async (data: DepartmentFormValues) => {
    setSaving(true)
    try {
      if (editingDept) {
        await api.patch(`/admin/departments/${editingDept.id}`, data)
        toast.success('Department updated successfully')
      } else {
        await api.post('/admin/departments', data)
        toast.success('Department created successfully')
      }
      setDialogOpen(false)
      fetchDepartments()
    } catch {
      toast.error(editingDept ? 'Failed to update department' : 'Failed to create department')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = (dept: Department) => {
    setDeletingDept(dept)
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deletingDept) return
    setDeleting(true)
    try {
      await api.delete(`/admin/departments/${deletingDept.id}`)
      toast.success('Department deleted successfully')
      setDeleteDialogOpen(false)
      setDeletingDept(null)
      fetchDepartments()
    } catch {
      toast.error('Failed to delete department')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Department Management</h1>
          <p className="text-muted-foreground">
            Organize your clinic into departments
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Department
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Departments</CardTitle>
          <CardDescription>{departments.length} departments</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : departments.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No departments yet. Create your first department.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[60px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((dept) => (
                    <TableRow key={dept.id}>
                      <TableCell className="font-medium">{dept.name}</TableCell>
                      <TableCell className="text-muted-foreground">{dept.slug}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {dept.description || '-'}
                      </TableCell>
                      <TableCell>{dept.display_order}</TableCell>
                      <TableCell>
                        <Badge variant={dept.is_active ? 'default' : 'destructive'}>
                          {dept.is_active ? 'Active' : 'Inactive'}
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
                            <DropdownMenuItem onClick={() => openEditDialog(dept)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => confirmDelete(dept)}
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

      {/* Add/Edit Department Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDept ? 'Edit Department' : 'Add New Department'}
            </DialogTitle>
            <DialogDescription>
              {editingDept
                ? 'Update department information.'
                : 'Create a new department for your clinic.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="e.g. Orthopedic Rehabilitation"
                {...register('name', { required: 'Name is required' })}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                placeholder="e.g. orthopedic-rehabilitation"
                {...register('slug', { required: 'Slug is required' })}
              />
              {errors.slug && (
                <p className="text-xs text-destructive">{errors.slug.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of this department..."
                {...register('description')}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                  id="display_order"
                  type="number"
                  min={0}
                  {...register('display_order', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-end gap-3 pb-1">
                <div className="space-y-2">
                  <Label>Active</Label>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={watchIsActive}
                      onCheckedChange={(checked: boolean) =>
                        setValue('is_active', checked)
                      }
                    />
                    <span className="text-sm text-muted-foreground">
                      {watchIsActive ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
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
                  : editingDept
                  ? 'Update'
                  : 'Create Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Department</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deletingDept?.name}&quot;? This
              may affect doctors and appointments in this department.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

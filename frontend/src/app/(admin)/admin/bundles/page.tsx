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
import type { BundlePackage, Department } from '@/types'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const bundleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  session_count: z.coerce.number().min(1, 'At least 1 session required'),
  price: z.coerce.number().min(0, 'Price must be 0 or more'),
  discount_pct: z.coerce.number().min(0).max(100, 'Max 100%'),
  department_id: z.string().min(1, 'Please select a department'),
  is_active: z.boolean(),
})

type BundleFormValues = z.infer<typeof bundleSchema>

export default function BundlesPage() {
  const [bundles, setBundles] = useState<BundlePackage[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingBundle, setEditingBundle] = useState<BundlePackage | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingBundle, setDeletingBundle] = useState<BundlePackage | null>(null)
  const [deleting, setDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BundleFormValues>()

  const watchIsActive = watch('is_active')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [bundlesRes, deptsRes] = await Promise.all([
        api.get('/admin/bundles'),
        api.get('/admin/departments'),
      ])
      const rawBundles = bundlesRes.data.bundles || []
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setBundles(rawBundles.map((b: Record<string, any>) => ({
        ...b,
        department: b.departments || b.department || null,
      })))
      setDepartments(deptsRes.data.departments || [])
    } catch {
      toast.error('Failed to load bundles')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const openAddDialog = () => {
    setEditingBundle(null)
    reset({
      name: '',
      description: '',
      session_count: 5,
      price: 0,
      discount_pct: 0,
      department_id: '',
      is_active: true,
    })
    setDialogOpen(true)
  }

  const openEditDialog = (bundle: BundlePackage) => {
    setEditingBundle(bundle)
    reset({
      name: bundle.name,
      description: bundle.description || '',
      session_count: bundle.session_count,
      price: bundle.price,
      discount_pct: bundle.discount_pct,
      department_id: bundle.department_id,
      is_active: bundle.is_active,
    })
    setDialogOpen(true)
  }

  const onSubmit = async (data: BundleFormValues) => {
    setSaving(true)
    try {
      if (editingBundle) {
        await api.patch(`/admin/bundles/${editingBundle.id}`, data)
        toast.success('Bundle updated successfully')
      } else {
        await api.post('/admin/bundles', data)
        toast.success('Bundle created successfully')
      }
      setDialogOpen(false)
      fetchData()
    } catch {
      toast.error(editingBundle ? 'Failed to update bundle' : 'Failed to create bundle')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = (bundle: BundlePackage) => {
    setDeletingBundle(bundle)
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deletingBundle) return
    setDeleting(true)
    try {
      await api.delete(`/admin/bundles/${deletingBundle.id}`)
      toast.success('Bundle deleted successfully')
      setDeleteDialogOpen(false)
      setDeletingBundle(null)
      fetchData()
    } catch {
      toast.error('Failed to delete bundle')
    } finally {
      setDeleting(false)
    }
  }

  const getDepartmentName = (id: string) =>
    departments.find((d) => d.id === id)?.name || 'N/A'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bundle Packages</h1>
          <p className="text-muted-foreground">
            Manage session bundle packages for patients
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Bundle
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Bundles</CardTitle>
          <CardDescription>{bundles.length} bundle packages</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : bundles.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No bundles yet. Create your first bundle package.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Sessions</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[60px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bundles.map((bundle) => (
                  <TableRow key={bundle.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{bundle.name}</p>
                        {bundle.description && (
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {bundle.description}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {bundle.department?.name || getDepartmentName(bundle.department_id)}
                    </TableCell>
                    <TableCell>{bundle.session_count} sessions</TableCell>
                    <TableCell>${bundle.price}</TableCell>
                    <TableCell>
                      {bundle.discount_pct > 0 ? (
                        <Badge variant="secondary">{bundle.discount_pct}% off</Badge>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={bundle.is_active ? 'default' : 'destructive'}>
                        {bundle.is_active ? 'Active' : 'Inactive'}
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
                          <DropdownMenuItem onClick={() => openEditDialog(bundle)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => confirmDelete(bundle)}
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

      {/* Add/Edit Bundle Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBundle ? 'Edit Bundle' : 'Add New Bundle'}
            </DialogTitle>
            <DialogDescription>
              {editingBundle
                ? 'Update the bundle package details.'
                : 'Create a new session bundle for patients.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Bundle Name</Label>
              <Input
                id="name"
                placeholder="e.g. 10-Session Sports Rehab Pack"
                {...register('name', { required: 'Name is required' })}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of this bundle..."
                {...register('description')}
              />
            </div>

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

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="session_count">Sessions</Label>
                <Input
                  id="session_count"
                  type="number"
                  min={1}
                  {...register('session_count', { valueAsNumber: true })}
                />
                {errors.session_count && (
                  <p className="text-xs text-destructive">{errors.session_count.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register('price', { valueAsNumber: true })}
                />
                {errors.price && (
                  <p className="text-xs text-destructive">{errors.price.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount_pct">Discount %</Label>
                <Input
                  id="discount_pct"
                  type="number"
                  min={0}
                  max={100}
                  {...register('discount_pct', { valueAsNumber: true })}
                />
                {errors.discount_pct && (
                  <p className="text-xs text-destructive">{errors.discount_pct.message}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={watchIsActive}
                onCheckedChange={(checked: boolean) => setValue('is_active', checked)}
              />
              <Label>Active</Label>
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
                  : editingBundle
                  ? 'Update Bundle'
                  : 'Create Bundle'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Bundle</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deletingBundle?.name}&quot;?
              Patients who already purchased this bundle will not be affected.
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

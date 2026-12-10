import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { apiRequest } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/api-error'

type CreatedCategory = { id: string; name: string }

type AddCategoryDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (id: string) => void
}

export function AddCategoryDialog({
  open,
  onOpenChange,
  onCreated,
}: AddCategoryDialogProps) {
  const { getAccessToken, user } = useAuth()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const canCreate = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  async function save() {
    if (!name.trim()) {
      toast.error('Category name is required')
      return
    }
    setSaving(true)
    try {
      const created = await apiRequest<CreatedCategory>('/categories', {
        method: 'POST',
        body: { name: name.trim() },
        token: getAccessToken(),
      })
      await queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success('Category added')
      onCreated(created.id)
      setName('')
      onOpenChange(false)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!canCreate) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New category</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <label htmlFor="new-category-name" className="text-sm font-medium">
            Name
          </label>
          <Input
            id="new-category-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Healthcare"
            className="h-10 rounded-md px-3"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void save()
              }
            }}
          />
        </div>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={saving} onClick={() => void save()}>
            <Plus className="mr-1 size-4" aria-hidden />
            Add
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
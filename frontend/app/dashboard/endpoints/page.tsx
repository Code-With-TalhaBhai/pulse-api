'use client'

// endpoints page relies on client‑side search params; disable static prerendering
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
// useSearchParams triggers CSR bailout during prerender, so read params in useEffect
import useSWR from 'swr'
import Link from 'next/link'
import { PageHeader } from '@/components/page-header'
import { API_BASE, fetcher } from '@/lib/api'
import { MethodBadge, StatusBadge } from '@/components/status-badge'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { DeleteDialog } from '@/components/ui/delete-dialog'
import { Plus, FileText, Clock, AlertTriangle, Loader2, ExternalLink, Edit3, Trash } from 'lucide-react'
import { toast } from 'sonner'


export default function EndpointsPage() {
  // derive projectId from window location once on client
  const [projectId, setProjectId] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setProjectId(params.get('projectId'));
  }, []);

  const url = projectId ? `/endpoints?projectId=${projectId}` : '/api/endpoints'

  const { data, isLoading, mutate } = useSWR(url.startsWith('/api') ? `${API_BASE}${url}` : url, fetcher)
  // const { data, isLoading, mutate } = useSWR(`${API_BASE}${url}`, fetcher)
  const { data: projectsData } = useSWR(`${API_BASE}/projects`, fetcher)
  const writableProjects = projectsData?.projects?.filter(
    (p: Record<string, unknown>) =>
      p.role === 'owner' || p.role === 'developer'
  )
  let canCreateEndpoint = writableProjects && writableProjects.length > 0
  if (projectId) {
    const pid = parseInt(projectId)
    canCreateEndpoint = writableProjects?.some((p: any) => p.id === pid) ?? false
  }
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({
    projectId: projectId || '',
    name: '',
    method: 'GET',
    url: '',
    expectedResponseTime: '200',
  })
  const [creating, setCreating] = useState(false)

  // edit endpoint state
  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    method: 'GET',
    url: '',
    expectedResponseTime: '200',
    status: 'active',
  })
  const [editing, setEditing] = useState(false)

  // delete endpoint state
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteName, setDeleteName] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch(`${API_BASE}/endpoints`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          projectId: parseInt(form.projectId),
          expectedResponseTime: parseInt(form.expectedResponseTime),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Endpoint created successfully')
      setForm({ projectId: projectId || '', name: '', method: 'GET', url: '', expectedResponseTime: '200' })
      setCreateOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create endpoint')
    } finally {
      setCreating(false)
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editId) return
    setEditing(true)
    try {
      const res = await fetch(`${API_BASE}/endpoints`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editId,
          ...editForm,
          expectedResponseTime: parseInt(editForm.expectedResponseTime),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Endpoint updated')
      setEditOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update endpoint')
    } finally {
      setEditing(false)
    }
  }

  // delete dialog handlers
  async function handleDeleteEndpoint() {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`${API_BASE}/endpoints`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteId }),
      })
      if (!res.ok) throw new Error('failed')
      toast.success('Endpoint deleted')
      mutate()
    } catch {
      toast.error('Could not delete endpoint')
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
      setDeleteId(null)
      setDeleteName('')
    }
  }

  return (
    <div>
      <PageHeader title="API Endpoints" description="Monitor and manage all your API endpoints">
        {canCreateEndpoint && (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Endpoint
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add API Endpoint</DialogTitle>
              <DialogDescription>Register a new API endpoint to monitor.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label>Project</Label>
                <select
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                  required
                >
                  <option value="">Select project</option>
                  {writableProjects?.map((p: Record<string, unknown>) => (
                    <option key={p.id as number} value={p.id as number}>
                      {p.name as string}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Endpoint Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Create Payment"
                  required
                />
              </div>
              <div className="flex gap-3">
                <div className="flex w-28 flex-col gap-2">
                  <Label>Method</Label>
                  <select
                    value={form.method}
                    onChange={(e) => setForm({ ...form, method: e.target.value })}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                  >
                    {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <Label>URL</Label>
                  <Input
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="https://api.example.com/v1/resource"
                    required
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Expected Response Time (ms)</Label>
                <Input
                  type="number"
                  value={form.expectedResponseTime}
                  onChange={(e) => setForm({ ...form, expectedResponseTime: e.target.value })}
                  placeholder="200"
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add Endpoint'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}
        {/* edit endpoint dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Endpoint</DialogTitle>
              <DialogDescription>Update endpoint details.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label>Endpoint Name</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="flex gap-3">
                <div className="flex w-28 flex-col gap-2">
                  <Label>Method</Label>
                  <select
                    value={editForm.method}
                    onChange={(e) => setEditForm({ ...editForm, method: e.target.value })}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                  >
                    {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <Label>URL</Label>
                  <Input
                    value={editForm.url}
                    onChange={(e) => setEditForm({ ...editForm, url: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Expected Response Time (ms)</Label>
                <Input
                  type="number"
                  value={editForm.expectedResponseTime}
                  onChange={(e) => setEditForm({ ...editForm, expectedResponseTime: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Status</Label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={editing}>
                  {editing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* delete endpoint dialog */}
        <DeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Endpoint"
          description={`Are you sure you want to delete endpoint "${deleteName}"? This action cannot be undone.`}
          loading={deleting}
          onConfirm={handleDeleteEndpoint}
        />
      </PageHeader>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="mb-2 h-5 w-48" />
                <Skeleton className="h-4 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {data?.endpoints?.map((ep: Record<string, unknown>) => (
            <Card key={ep.id as number} className="transition-colors hover:border-primary/20">
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <MethodBadge method={ep.method as string} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-foreground">{ep.name as string}</h3>
                        <StatusBadge status={ep.status as 'active' | 'inactive'} />
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-muted-foreground">
                        {ep.url as string}
                        <ExternalLink className="h-3 w-3" />
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Project: {ep.project_name as string}
                      </p>
                    </div>
                    {writableProjects?.some((p: any) => p.id === ep.project_id) && (
                      <div className="ml-auto flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditId(ep.id as number)
                            setEditForm({
                              name: ep.name as string,
                              method: ep.method as string,
                              url: ep.url as string,
                              expectedResponseTime: (ep.expected_response_time as number).toString(),
                              status: ep.status as 'active' | 'inactive',
                            })
                            setEditOpen(true)
                          }}
                        >
                          <Edit3 className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteId(ep.id as number)
                            setDeleteName(ep.name as string)
                            setDeleteOpen(true)
                          }}
                        >
                          <Trash className="h-4 w-4 text-red-500" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="font-mono">{ep.avg_response_time_24h as number}ms</span>
                      <span>avg</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span className="font-mono">{ep.error_rate_24h as number}%</span>
                      <span>errors</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{ep.total_logs as number}</span>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/dashboard/logs?endpointId=${ep.id}`}>
                        Logs
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {data?.endpoints?.length === 0 && (
            <div className="rounded-lg border border-dashed border-border py-12 text-center">
              <p className="text-sm text-muted-foreground">
                No endpoints found. Add one to start monitoring.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

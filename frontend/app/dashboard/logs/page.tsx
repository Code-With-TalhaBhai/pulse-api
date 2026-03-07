'use client'

// runtime rendering required when using useSearchParams
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
// avoid useSearchParams in SSR, use URLSearchParams in effect
import useSWR from 'swr'
import Link from 'next/link'
import { PageHeader } from '@/components/page-header'
import { API_BASE, fetcher } from '@/lib/api'
import { StatusCodeBadge, MethodBadge } from '@/components/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { ChevronLeft, ChevronRight, Filter, Plus, Edit3, Trash } from 'lucide-react'
import { toast } from 'sonner'


function formatDate(date: string) {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function LogsPage() {
  const [endpointId, setEndpointId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEndpointId(params.get('endpointId'));
    setProjectId(params.get('projectId'));
  }, []);
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('all')

  // create log state
  const [createOpen, setCreateOpen] = useState(false)
  const [logEndpoint, setLogEndpoint] = useState(endpointId || '')
  const [logStatus, setLogStatus] = useState('200')
  const [logResponse, setLogResponse] = useState('0')
  const [submittingLog, setSubmittingLog] = useState(false)

  // editing existing log
  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [editStatus, setEditStatus] = useState('200')
  const [editResponse, setEditResponse] = useState('0')
  const [editSubmitting, setEditSubmitting] = useState(false)

  // delete log state
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  const params = new URLSearchParams()
  if (endpointId) params.set('endpointId', endpointId)
  if (projectId) params.set('projectId', projectId)
  if (statusFilter !== 'all') params.set('status', statusFilter)
  params.set('page', page.toString())
  params.set('limit', '25')

  const { data, isLoading, mutate } = useSWR(`${API_BASE}/logs?${params.toString()}`, fetcher)

  async function handleDeleteLog() {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`${API_BASE}/logs`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteId }),
      })
      if (!res.ok) throw new Error('Failed')
      toast.success('Log deleted')
      mutate()
    } catch {
      toast.error('Could not delete')
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
      setDeleteId(null)
    }
  }
  const { data: teamsData } = useSWR(`${API_BASE}/teams`, fetcher)
  const { data: projectsData } = useSWR(`${API_BASE}/projects`, fetcher)

  // available endpoints for log creation (scope by project if selected)
  // build API path without leading /api; API_BASE already contains it
  const endpointsUrl = projectId ? `/endpoints?projectId=${projectId}` : '/endpoints'
  const { data: endpointsData } = useSWR(`${API_BASE}${endpointsUrl}`, fetcher)

  // determine if current context has at least one editable endpoint/project
  let hasWriteAccess = false
  if (endpointId && endpointsData?.endpoints) {
    hasWriteAccess = endpointsData.endpoints.some((ep: any) => {
      const proj = projectsData?.projects?.find((p: any) => p.id === ep.project_id)
      return proj && (proj.role === 'owner' || proj.role === 'developer')
    })
  } else if (projectId) {
    const pid = parseInt(projectId)
    const proj = projectsData?.projects?.find((p: any) => p.id === pid)
    hasWriteAccess = !!proj && (proj.role === 'owner' || proj.role === 'developer')
  } else {
    hasWriteAccess = teamsData?.teams?.some(
      (t: Record<string, unknown>) =>
        t.role === 'owner' || t.role === 'developer'
    )
  }

  return (
    <div>
      <PageHeader
        title="API Logs"
        description={
          endpointId
            ? 'Logs for selected endpoint'
            : projectId
            ? 'Logs for selected project'
            : 'All API request logs across your projects'
        }
      >
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex rounded-md border border-border">
            {['all', 'success', 'error'].map((f) => (
              <button
                key={f}
                onClick={() => {
                  setStatusFilter(f)
                  setPage(1)
                }}
                className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === f
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                } ${f === 'all' ? 'rounded-l-md' : ''} ${f === 'error' ? 'rounded-r-md' : ''}`}
              >
                {f}
              </button>
            ))}
          </div>
          {hasWriteAccess && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="ml-4">
                  <Plus className="mr-1 h-4 w-4" />
                  Add Log
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Submit Log</DialogTitle>
                  <DialogDescription>
                    Manually add a log entry for an endpoint.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setSubmittingLog(true)
                    try {
                      const res = await fetch(`${API_BASE}/logs`, {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          endpointId: parseInt(logEndpoint),
                          statusCode: parseInt(logStatus),
                          responseTime: parseInt(logResponse),
                        }),
                      })
                      const json = await res.json()
                      if (!res.ok) throw new Error(json.error || 'Failed')
                      toast.success('Log submitted')
                      setCreateOpen(false)
                      setLogEndpoint('')
                      setLogStatus('200')
                      setLogResponse('0')
                      mutate()
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : 'Could not submit log')
                    } finally {
                      setSubmittingLog(false)
                    }
                  }}
                  className="flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <Label>Endpoint</Label>
                    <select
                      value={logEndpoint}
                      onChange={(e) => setLogEndpoint(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                      required
                    >
                      <option value="">Select endpoint</option>
                      {endpointsData?.endpoints?.map((ep: Record<string, unknown>) => (
                        <option key={ep.id as number} value={ep.id as number}>
                          {ep.name as string}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label>Status Code</Label>
                    <Input
                      type="number"
                      value={logStatus}
                      onChange={(e) => setLogStatus(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label>Response Time (ms)</Label>
                    <Input
                      type="number"
                      value={logResponse}
                      onChange={(e) => setLogResponse(e.target.value)}
                      required
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={submittingLog}>
                      {submittingLog ? 'Saving...' : 'Submit'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>        {/* delete log dialog */}
        <DeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Log Entry"
          description="Are you sure you want to delete this log entry? This action cannot be undone."
          loading={deleting}
          onConfirm={handleDeleteLog}
        />      </PageHeader>

      {/* analytics summary */}
      {data?.stats && (
        <div className="mb-4 flex gap-6">
          <div className="text-sm">
            <span className="font-medium">Avg response:</span> {data.stats.avg_response_time}ms
          </div>
          <div className="text-sm">
            <span className="font-medium">Success rate:</span> {data.stats.success_rate}%
          </div>
          <div className="text-sm">
            <span className="font-medium">Total calls:</span> {data.total}
          </div>
        </div>
      )}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {data?.total ?? 0} total entries
            </CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              Page {data?.page ?? 1} of {data?.totalPages ?? 1}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">Endpoint</th>
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">Method</th>
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">Status</th>
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">Response</th>
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">Project</th>
                      <th className="pb-2 pr-3 font-medium text-muted-foreground">By</th>
                      <th className="pb-2 font-medium text-muted-foreground">Timestamp</th>
                      {hasWriteAccess && <th className="pb-2 font-medium text-muted-foreground">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data?.logs?.map((log: Record<string, unknown>) => (
                      <tr
                        key={log.id as number}
                        className="border-b border-border/50 last:border-0"
                      >
                        <td className="py-2 pr-3">
                          <span className="font-medium text-foreground">{log.endpoint_name as string}</span>
                        </td>
                        <td className="py-2 pr-3">
                          <MethodBadge method={log.method as string} />
                        </td>
                        <td className="py-2 pr-3">
                          <StatusCodeBadge code={log.status_code as number} />
                        </td>
                        <td className="py-2 pr-3 font-mono text-xs text-foreground">
                          {log.response_time as number}ms
                        </td>
                        <td className="py-2 pr-3 text-xs text-muted-foreground">
                          {log.project_name as string}
                        </td>
                        <td className="py-2 pr-3 text-xs text-muted-foreground">
                          {(log.created_by_name as string) || '-'}
                        </td>
                        <td className="py-2 text-xs text-muted-foreground">
                          {formatDate(log.logged_at as string)}
                        </td>
                        {hasWriteAccess && (
                          <td className="py-2 pr-3">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditId(log.id as number)
                                  setEditStatus((log.status_code as number).toString())
                                  setEditResponse((log.response_time as number).toString())
                                  setEditOpen(true)
                                }}
                              >
                                <Edit3 className="h-4 w-4 text-muted-foreground" />
                              </button>
                              <button
                                onClick={() => {
                                  setDeleteId(log.id as number)
                                  setDeleteOpen(true)
                                }}
                              >
                                <Trash className="h-4 w-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                    {data?.logs?.length === 0 && (
                      <tr>
                        <td colSpan={hasWriteAccess ? 8 : 7} className="py-8 text-center text-muted-foreground">
                          No logs found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {(data?.totalPages ?? 1) > 1 && (
                <div className="mt-4 flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {page} / {data?.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(data?.totalPages ?? 1, p + 1))}
                    disabled={page >= (data?.totalPages ?? 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* edit log modal */}
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Log</DialogTitle>
                    <DialogDescription>Modify status code or response time.</DialogDescription>
                  </DialogHeader>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!editId) return
                      setEditSubmitting(true)
                      try {
                        const res = await fetch(`${API_BASE}/logs`, {
                          method: 'PATCH',
                          credentials: 'include',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            id: editId,
                            statusCode: parseInt(editStatus),
                            responseTime: parseInt(editResponse),
                          }),
                        })
                        const json = await res.json()
                        if (!res.ok) throw new Error(json.error || 'Failed')
                        toast.success('Log updated')
                        setEditOpen(false)
                        mutate()
                      } catch (err: unknown) {
                        toast.error(err instanceof Error ? err.message : 'Could not update log')
                      } finally {
                        setEditSubmitting(false)
                      }
                    }}
                    className="flex flex-col gap-4"
                  >
                    <div className="flex flex-col gap-2">
                      <Label>Status Code</Label>
                      <Input
                        type="number"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label>Response Time (ms)</Label>
                      <Input
                        type="number"
                        value={editResponse}
                        onChange={(e) => setEditResponse(e.target.value)}
                        required
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={editSubmitting}>
                        {editSubmitting ? 'Saving...' : 'Update'}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

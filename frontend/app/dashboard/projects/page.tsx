'use client'

import { useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { PageHeader } from '@/components/page-header'
import { API_BASE, fetcher } from '@/lib/api'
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
import { Plus, FolderOpen, Globe, Loader2, Edit3, Trash } from 'lucide-react'
import { toast } from 'sonner'


export default function ProjectsPage() {
  const { data, isLoading, mutate } = useSWR(`${API_BASE}/projects`, fetcher)
  const { data: teamsData } = useSWR(`${API_BASE}/teams`, fetcher)
  const canCreateProject = teamsData?.teams?.some(
    (t: Record<string, unknown>) =>
      t.role === 'owner' || t.role === 'developer'
  )
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [teamId, setTeamId] = useState('')
  const [creating, setCreating] = useState(false)

  // edit state
  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editing, setEditing] = useState(false)

  // delete project state
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteName, setDeleteName] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, teamId: parseInt(teamId) }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Project created successfully')
      setName('')
      setDescription('')
      setCreateOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create project')
    } finally {
      setCreating(false)
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editId) return
    setEditing(true)
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editId, name: editName, description: editDescription }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Project updated')
      setEditOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update project')
    } finally {
      setEditing(false)
    }
  }

  async function handleDeleteProject() {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteId }),
      })
      if (!res.ok) throw new Error('failed')
      toast.success('Project deleted')
      mutate()
    } catch {
      toast.error('Could not delete project')
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
      setDeleteId(null)
      setDeleteName('')
    }
  }

  return (
    <div>
      <PageHeader title="Projects" description="Organize API endpoints by project">
        {canCreateProject && (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Project</DialogTitle>
              <DialogDescription>Add a new project to a team.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-team">Team</Label>
                <select
                  id="project-team"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                  required
                >
                  <option value="">Select a team</option>
                  {teamsData?.teams
                    ?.filter((t: Record<string, unknown>) =>
                      t.role === 'owner' || t.role === 'developer'
                    )
                    .map((t: Record<string, unknown>) => (
                      <option key={t.id as number} value={t.id as number}>
                        {t.name as string}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-name">Project Name</Label>
                <Input
                  id="project-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Payment Gateway"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-desc">Description</Label>
                <Input
                  id="project-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description (optional)"
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Project'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}
        {/* edit project dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Project</DialogTitle>
              <DialogDescription>Modify project details.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-name">Project Name</Label>
                <Input
                  id="project-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-desc">Description</Label>
                <Input
                  id="project-desc"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={editing}>
                  {editing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* delete project dialog */}
        <DeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Project"
          description={`Are you sure you want to delete project "${deleteName}"? This action cannot be undone.`}
          loading={deleting}
          onConfirm={handleDeleteProject}
        />
      </PageHeader>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="mb-3 h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.projects?.map((project: Record<string, unknown>) => (
            <Card key={project.id as number} className="transition-colors hover:border-primary/30">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{project.name as string}</CardTitle>
                  <div className="flex items-center gap-2">
                    {((project.role === 'owner' || project.role === 'developer')) && (
                      <>
                        <button
                          onClick={() => {
                            setEditId(project.id as number)
                            setEditName(project.name as string)
                            setEditDescription((project.description as string) || '')
                            setEditOpen(true)
                          }}
                        >
                          <Edit3 className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteId(project.id as number)
                            setDeleteName(project.name as string)
                            setDeleteOpen(true)
                          }}
                        >
                          <Trash className="h-4 w-4 text-red-500" />
                        </button>
                      </>
                    )}
                    <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                </div>
                {typeof project.description === 'string' && (
                  <p className="text-sm text-muted-foreground">{project.description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5" />
                    {project.endpoint_count as number} endpoints
                  </span>
                  <span className="text-xs text-primary">
                    {project.active_endpoint_count as number} active
                  </span>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">
                  Team: {project.team_name as string}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/endpoints?projectId=${project.id}`}>
                      View Endpoints
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/logs?projectId=${project.id}`}>
                      View Logs
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {data?.projects?.length === 0 && (
            <div className="col-span-full rounded-lg border border-dashed border-border py-12 text-center">
              <FolderOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No projects yet. Create one to start tracking APIs.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

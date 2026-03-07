'use client'

import { useState } from 'react'
import useSWR from 'swr'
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
import { Plus, Users, FolderOpen, Crown, Code, Eye, Loader2, Edit3, Trash } from 'lucide-react'
import { toast } from 'sonner'


function TeamMembersList({ teamId, userRole }: { teamId: number; userRole?: string }) {
  // avoid firing request when teamId is missing/NaN
  const url = teamId ? `${API_BASE}/teams/${teamId}/members` : null
  const { data, isLoading, mutate } = useSWR(url, fetcher)
  const { data: meData } = useSWR(`${API_BASE}/auth/me`, fetcher)
  const currentUserId = meData?.id as number | undefined

  const [addOpen, setAddOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteMember, setDeleteMember] = useState<{ id: number; name: string } | null>(null)


  const [email, setEmail] = useState('')
  const [role, setRole] = useState('developer')
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isOwner = userRole === 'owner'

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault()
    setAdding(true)
    try {
      const res = await fetch(`/api/teams/${teamId}/members`, {
        method: 'POST',        credentials: 'include',        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, memberRole: role }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Member added successfully')
      setEmail('')
      setAddOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add member')
    } finally {
      setAdding(false)
    }
  }

  const roleIcon = (r: string) => {
    if (r === 'owner') return <Crown className="h-3.5 w-3.5 text-warning" />
    if (r === 'developer') return <Code className="h-3.5 w-3.5 text-primary" />
    return <Eye className="h-3.5 w-3.5 text-muted-foreground" />
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Members</h3>
        {isOwner && (
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Team Member</DialogTitle>
              <DialogDescription>Invite an existing user by email address.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddMember} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="member-email">Email</Label>
                <Input
                  id="member-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="member-role">Role</Label>
                <select
                  id="member-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm"
                >
                  <option value="developer">Developer</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={adding}>
                  {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {data?.members?.map((m: Record<string, unknown>) => {
          const isSelf = currentUserId === (m.user_id as number)
          return (
          <div
            key={m.id as number}
            className="flex items-center justify-between rounded-md border border-border bg-muted/30 px-3 py-2"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {(m.name as string).charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{m.name as string}</p>
                <p className="text-xs text-muted-foreground">{m.email as string}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium capitalize text-muted-foreground">
              {roleIcon(m.role as string)}
              {m.role as string}
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const newRole = prompt('Enter new role (owner/developer/viewer):', m.role as string)
                    if (newRole && newRole !== m.role) {
                      if (!teamId) return;
                      fetch(`/api/teams/${teamId}/members`, {
                        method: 'PATCH',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ memberId: m.id, newRole }),
                      }).then((r) => r.ok && mutate())
                    }
                  }}
                >
                  <Edit3 className="h-4 w-4 text-muted-foreground" />
                </button>
                {!isSelf && (
                <button
                  onClick={() => {
                    setDeleteMember({ id: m.id as number, name: m.name as string })
                    setDeleteOpen(true)
                  }}
                >
                  <Trash className="h-4 w-4 text-red-500" />
                </button>
                )}
              </div>
            )}
          </div>
          )
        })}
        {/* delete confirmation dialog */}
        <DeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Remove Member"
          description={
            deleteMember
              ? `Are you sure you want to remove ${deleteMember.name} from this team? This action cannot be undone.`
              : ''
          }
          loading={deleting}
          onConfirm={async () => {
            if (!deleteMember) return
            setDeleting(true)
            try {
              if (!teamId) throw new Error('Invalid team')
              const res = await fetch(`/api/teams/${teamId}/members`, {
                method: 'DELETE',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ memberId: deleteMember.id }),
              })
              if (!res.ok) throw new Error('failed')
              toast.success('Member removed')
              mutate()
            } catch {
              toast.error('Could not remove member')
            } finally {
              setDeleting(false)
              setDeleteOpen(false)
              setDeleteMember(null)
            }
          }}
        />
      </div>
    </div>
  )
}

export default function TeamPage() {
  const { data, isLoading, mutate } = useSWR(`${API_BASE}/teams`, fetcher)
  const [createOpen, setCreateOpen] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [creating, setCreating] = useState(false)

  // edit team state
  const [editTeamOpen, setEditTeamOpen] = useState(false)
  const [editTeamId, setEditTeamId] = useState<number | null>(null)
  const [editTeamName, setEditTeamName] = useState('')
  const [editingTeam, setEditingTeam] = useState(false)

  // delete team state
  const [deleteTeamId, setDeleteTeamId] = useState<number | null>(null)
  const [deleteTeamName, setDeleteTeamName] = useState('')
  const [deleteTeamOpen, setDeleteTeamOpen] = useState(false)
  const [deletingTeam, setDeletingTeam] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch(`${API_BASE}/teams`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: teamName }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Team created successfully')
      setTeamName('')
      setCreateOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create team')
    } finally {
      setCreating(false)
    }
  }

  async function handleEditTeam(e: React.FormEvent) {
    e.preventDefault()
    if (!editTeamId) return
    setEditingTeam(true)
    try {
      const res = await fetch(`${API_BASE}/teams`, {
        method: 'PATCH',        credentials: 'include',        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: editTeamId, name: editTeamName }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Team updated')
      setEditTeamOpen(false)
      mutate()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update team')
    } finally {
      setEditingTeam(false)
    }
  }

  return (
    <div>
      <PageHeader title="Team" description="Manage your teams and members">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Team
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Team</DialogTitle>
              <DialogDescription>Create a new team to organize your projects.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="team-name">Team Name</Label>
                <Input
                  id="team-name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Backend Team"
                  required
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Team'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* edit team dialog */}
        <Dialog open={editTeamOpen} onOpenChange={setEditTeamOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Team</DialogTitle>
              <DialogDescription>Change the team name.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditTeam} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-team-name">Team Name</Label>
                <Input
                  id="edit-team-name"
                  value={editTeamName}
                  onChange={(e) => setEditTeamName(e.target.value)}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={editingTeam}>
                  {editingTeam ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* delete team dialog */}
        <DeleteDialog
          open={deleteTeamOpen}
          onOpenChange={setDeleteTeamOpen}
          title="Delete Team"
          description={`Are you sure you want to delete team "${deleteTeamName}"? This action cannot be undone.`}
          loading={deletingTeam}
          onConfirm={async () => {
            if (!deleteTeamId) return
            setDeletingTeam(true)
            try {
              const res = await fetch(`${API_BASE}/teams`, {
                method: 'DELETE',                credentials: 'include',                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ teamId: deleteTeamId }),
              })
              if (!res.ok) throw new Error('failed')
              toast.success('Team deleted')
              mutate()
            } catch {
              toast.error('Could not delete team')
            } finally {
              setDeletingTeam(false)
              setDeleteTeamOpen(false)
              setDeleteTeamId(null)
            }
          }}
        />
      </PageHeader>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="mb-3 h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {data?.teams?.map((team: Record<string, unknown>) => (
            <Card key={team.id as number}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{team.name as string}</CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium capitalize text-primary">
                      {team.role as string}
                    </span>
                    {team.role === 'owner' && (
                      <>
                        <button
                          onClick={() => {
                            setEditTeamId(team.id as number)
                            setEditTeamName(team.name as string)
                            setEditTeamOpen(true)
                          }}
                        >
                          <Edit3 className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteTeamId(team.id as number)
                            setDeleteTeamName(team.name as string)
                            setDeleteTeamOpen(true)
                          }}
                        >
                          <Trash className="h-4 w-4 text-red-500" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {team.member_count as number} members
                  </span>
                  <span className="flex items-center gap-1">
                    <FolderOpen className="h-3.5 w-3.5" />
                    {team.project_count as number} projects
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <TeamMembersList teamId={team.id as number} userRole={team.role as string} />
              </CardContent>
            </Card>
          ))}
          {data?.teams?.length === 0 && (
            <div className="col-span-full rounded-lg border border-dashed border-border py-12 text-center">
              <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No teams yet. Create one to get started.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

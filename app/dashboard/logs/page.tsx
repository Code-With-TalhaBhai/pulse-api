'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import useSWR from 'swr'
import { PageHeader } from '@/components/page-header'
import { StatusCodeBadge, MethodBadge } from '@/components/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, Filter } from 'lucide-react'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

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
  const searchParams = useSearchParams()
  const endpointId = searchParams.get('endpointId')
  const projectId = searchParams.get('projectId')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const params = new URLSearchParams()
  if (endpointId) params.set('endpointId', endpointId)
  if (projectId) params.set('projectId', projectId)
  if (statusFilter !== 'all') params.set('status', statusFilter)
  params.set('page', page.toString())
  params.set('limit', '25')

  const { data, isLoading } = useSWR(`/api/logs?${params.toString()}`, fetcher)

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
        </div>
      </PageHeader>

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
                      </tr>
                    ))}
                    {data?.logs?.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

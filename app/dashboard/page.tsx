'use client'

import useSWR from 'swr'
import { Globe, Activity, Clock, AlertTriangle, Users, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/stat-card'
import { StatusCodeBadge, MethodBadge } from '@/components/status-badge'
import { PageHeader } from '@/components/page-header'
import { Skeleton } from '@/components/ui/skeleton'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatDate(date: string) {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function DashboardOverview() {
  const { data, isLoading } = useSWR('/api/dashboard/overview', fetcher)

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Overview" description="Your API monitoring at a glance" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <Skeleton className="mb-2 h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Overview" description="Your API monitoring at a glance" />

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Endpoints"
          value={data?.totalEndpoints ?? 0}
          subtitle={`${data?.activeEndpoints ?? 0} active`}
          icon={Globe}
        />
        <StatCard
          title="Avg Response Time"
          value={`${data?.avgResponseTime ?? 0}ms`}
          subtitle="Last 24 hours"
          icon={Clock}
        />
        <StatCard
          title="Error Rate"
          value={`${data?.errorRate ?? 0}%`}
          subtitle="Last 24 hours"
          icon={AlertTriangle}
        />
        <StatCard
          title="Total Requests"
          value={data?.totalRequests ?? 0}
          subtitle="Last 24 hours"
          icon={Zap}
        />
        <StatCard
          title="Active Endpoints"
          value={data?.activeEndpoints ?? 0}
          subtitle="Currently monitored"
          icon={Activity}
        />
        <StatCard
          title="Team Members"
          value={data?.teamMembers ?? 0}
          subtitle="Across all teams"
          icon={Users}
        />
      </div>

      {/* Recent Logs */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data?.recentLogs?.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No recent activity
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Endpoint</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Method</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Status</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Response</th>
                    <th className="pb-2 font-medium text-muted-foreground">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.recentLogs?.map((log: Record<string, unknown>) => (
                    <tr key={log.id as number} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-4">
                        <div>
                          <p className="font-medium text-foreground">{log.endpoint_name as string}</p>
                          <p className="text-xs text-muted-foreground">{log.project_name as string}</p>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <MethodBadge method={log.method as string} />
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusCodeBadge code={log.status_code as number} />
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-foreground">
                        {log.response_time as number}ms
                      </td>
                      <td className="py-2.5 text-xs text-muted-foreground">
                        {formatDate(log.logged_at as string)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

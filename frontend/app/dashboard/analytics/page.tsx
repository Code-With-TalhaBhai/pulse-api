'use client'

import useSWR from 'swr'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PageHeader } from '@/components/page-header'
import { MethodBadge } from '@/components/status-badge'
import { Skeleton } from '@/components/ui/skeleton'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

const PIE_COLORS = ['#0d9488', '#14b8a6', '#f59e0b', '#ef4444']

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export default function AnalyticsPage() {
  const { data, isLoading } = useSWR('/api/analytics', fetcher)

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Analytics" description="Performance insights and trends over the last 30 days" />
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  const trendData = (data?.responseTimeTrend || []).map(
    (d: { date: string; avg_response_time: number; request_count: number; error_count: number }) => ({
      ...d,
      date: formatDate(d.date),
    })
  )

  const statusData = data?.statusDistribution || []
  const topEndpoints = data?.topEndpoints || []
  const projectBreakdown = data?.projectBreakdown || []

  return (
    <div>
      <PageHeader title="Analytics" description="Performance insights and trends over the last 30 days" />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Response Time Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Response Time Trend</CardTitle>
            <CardDescription>Average response time (ms) over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_response_time"
                    stroke="#0d9488"
                    strokeWidth={2}
                    dot={false}
                    name="Avg Response Time (ms)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Request Volume */}
        <Card>
          <CardHeader>
            <CardTitle>Request Volume</CardTitle>
            <CardDescription>Daily request count and errors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="request_count" fill="#0d9488" radius={[4, 4, 0, 0]} name="Requests" />
                  <Bar dataKey="error_count" fill="#ef4444" radius={[4, 4, 0, 0]} name="Errors" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Status Code Distribution</CardTitle>
            <CardDescription>Breakdown of response status codes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="h-56 w-56 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="count"
                      nameKey="category"
                      paddingAngle={3}
                    >
                      {statusData.map((_: unknown, index: number) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-card)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2">
                {statusData.map((s: { category: string; count: number }, i: number) => (
                  <div key={s.category} className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="text-sm text-muted-foreground">{s.category}</span>
                    <span className="ml-auto font-mono text-sm font-medium text-foreground">
                      {s.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Endpoints */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top Endpoints</CardTitle>
            <CardDescription>Most active endpoints ranked by request volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-3 font-medium text-muted-foreground">Endpoint</th>
                    <th className="pb-2 pr-3 font-medium text-muted-foreground">Method</th>
                    <th className="pb-2 pr-3 font-medium text-muted-foreground">Project</th>
                    <th className="pb-2 pr-3 text-right font-medium text-muted-foreground">Requests</th>
                    <th className="pb-2 pr-3 text-right font-medium text-muted-foreground">Avg Response</th>
                    <th className="pb-2 text-right font-medium text-muted-foreground">Error Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {topEndpoints.map((ep: Record<string, unknown>, i: number) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-3 font-medium text-foreground">{ep.name as string}</td>
                      <td className="py-2.5 pr-3">
                        <MethodBadge method={ep.method as string} />
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{ep.project_name as string}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-foreground">
                        {ep.total_requests as number}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-foreground">
                        {ep.avg_response_time as number}ms
                      </td>
                      <td className="py-2.5 text-right font-mono text-foreground">
                        {ep.error_rate as number}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Project Breakdown */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Project Breakdown</CardTitle>
            <CardDescription>Performance comparison across projects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              {projectBreakdown.map((p: Record<string, unknown>) => (
                <div
                  key={p.project_name as string}
                  className="rounded-lg border border-border bg-muted/30 p-4"
                >
                  <h4 className="font-semibold text-foreground">{p.project_name as string}</h4>
                  <div className="mt-3 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Total Requests</span>
                      <span className="font-mono font-medium text-foreground">
                        {p.total_requests as number}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Avg Response</span>
                      <span className="font-mono font-medium text-foreground">
                        {p.avg_response_time as number}ms
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Error Rate</span>
                      <span className="font-mono font-medium text-foreground">
                        {p.error_rate as number}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

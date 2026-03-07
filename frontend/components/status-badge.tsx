import { cn } from '@/lib/utils'

export function StatusCodeBadge({ code }: { code: number }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-mono font-medium',
        code >= 200 && code < 300 && 'bg-success/10 text-success',
        code >= 300 && code < 400 && 'bg-warning/10 text-warning',
        code >= 400 && code < 500 && 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
        code >= 500 && 'bg-destructive/10 text-destructive'
      )}
    >
      {code}
    </span>
  )
}

export function MethodBadge({ method }: { method: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-mono font-semibold',
        method === 'GET' && 'bg-primary/10 text-primary',
        method === 'POST' && 'bg-success/10 text-success',
        method === 'PUT' && 'bg-warning/10 text-warning',
        method === 'DELETE' && 'bg-destructive/10 text-destructive',
        method === 'PATCH' && 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
      )}
    >
      {method}
    </span>
  )
}

export function StatusBadge({ status }: { status: 'active' | 'inactive' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        status === 'active'
          ? 'bg-success/10 text-success'
          : 'bg-muted text-muted-foreground'
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          status === 'active' ? 'bg-success' : 'bg-muted-foreground'
        )}
      />
      {status === 'active' ? 'Active' : 'Inactive'}
    </span>
  )
}

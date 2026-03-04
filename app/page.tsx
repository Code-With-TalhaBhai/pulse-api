import Link from 'next/link'
import { Activity, BarChart3, Bell, Globe, Shield, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'

const features = [
  { icon: Globe, title: 'Endpoint Monitoring', desc: 'Track every API endpoint with real-time status codes and response times.' },
  { icon: BarChart3, title: 'Analytics & Reports', desc: 'Visualize trends, identify bottlenecks, and export team performance reports.' },
  { icon: Shield, title: 'Team Roles', desc: 'Manage owners, developers, and viewers with role-based access control.' },
  { icon: Bell, title: 'Status Alerts', desc: 'See active and inactive endpoints at a glance across all your projects.' },
  { icon: Zap, title: 'Fast Insights', desc: 'Average response times, error rates, and P95 latencies calculated automatically.' },
  { icon: Activity, title: 'Live Logs', desc: 'Browse, filter, and search through thousands of API log entries.' },
]

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold tracking-tight">PulseAPI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
            <Activity className="h-3.5 w-3.5" />
            API Monitoring Made Simple
          </div>
          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
            Monitor APIs. <br className="hidden md:block" />
            Empower Your Team.
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
            PulseAPI gives engineering teams real-time visibility into API performance, health, and reliability with built-in collaboration and reporting.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">Start Free</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">View Demo</Link>
            </Button>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-border bg-muted/30 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="mb-12 text-center text-2xl font-bold tracking-tight md:text-3xl">
              Everything you need to keep APIs healthy
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/30">
                  <f.icon className="mb-3 h-5 w-5 text-primary" />
                  <h3 className="mb-1 font-semibold text-card-foreground">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="py-20">
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 px-6 md:grid-cols-4">
            {[
              { value: '99.9%', label: 'Uptime Tracking' },
              { value: '<50ms', label: 'Dashboard Load' },
              { value: '11+', label: 'Endpoints Ready' },
              { value: '3', label: 'Team Roles' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-bold text-primary">{s.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-border bg-muted/30 py-20">
          <div className="mx-auto flex max-w-2xl flex-col items-center px-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              Ready to monitor your APIs?
            </h2>
            <p className="mt-3 text-muted-foreground">
              Get started in seconds. No credit card required.
            </p>
            <Button size="lg" className="mt-6" asChild>
              <Link href="/register">Create Free Account</Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="h-4 w-4" />
            <span>PulseAPI</span>
          </div>
          <p className="text-sm text-muted-foreground">Built for engineering teams.</p>
        </div>
      </footer>
    </div>
  )
}

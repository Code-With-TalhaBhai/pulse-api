import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const _inter = Inter({ subsets: ["latin"] });
const _jetbrainsMono = JetBrains_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'PulseAPI - API Monitoring & Team Reporting',
  description: 'Monitor API endpoints, track performance metrics, and generate team reports with PulseAPI.',
}

export const viewport: Viewport = {
  themeColor: '#0d9488',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        <Toaster position="top-right" richColors />
        <Analytics />
      </body>
    </html>
  )
}





// Cannot update a component (`LinkComponent`) while rendering a different component (`DashboardSidebar`). To locate the bad setState() call inside `DashboardSidebar`, follow the stack trace as described in https://react.dev/link/setstate-in-render

// All users must be listed in the Add Team Member modal

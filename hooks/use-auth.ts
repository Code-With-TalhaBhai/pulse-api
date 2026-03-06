'use client'

import useSWR from 'swr'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect } from 'react'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useAuth(requireAuth = false) {
  const router = useRouter()
  const { data, error, isLoading, mutate } = useSWR('/api/auth/me', fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  const user = data?.user || null

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      await mutate()
      router.push('/dashboard')
      return json.user
    },
    [mutate, router]
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      await mutate()
      router.push('/dashboard')
      return json.user
    },
    [mutate, router]
  )

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    await mutate(null, false)
    router.push('/')
  }, [mutate, router])

  // redirect if auth is required and we don't have a user
  React.useEffect(() => {
    if (requireAuth && !isLoading && !user) {
      router.push('/login')
    }
  }, [requireAuth, isLoading, user, router])

  return { user, isLoading, error, login, register, logout }
}

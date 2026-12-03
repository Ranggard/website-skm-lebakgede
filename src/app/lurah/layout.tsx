'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { StaffDashboardProvider } from '@/src/features/dashboard/context/StaffDashboardContext'

function LurahAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    const savedUser = localStorage.getItem('adminUser')

    if (!token || !savedUser) {
      router.replace('/dashboard')
      return
    }

    try {
      const parsed = JSON.parse(savedUser)
      if (parsed.role !== 'lurah' && parsed.role !== 'admin') {
        router.replace('/staf')
        return
      }
      setAuthChecked(true)
    } catch {
      router.replace('/dashboard')
    }
  }, [router])

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return <>{children}</>
}

export default function LurahLayout({ children }: { children: React.ReactNode }) {
  return (
    <StaffDashboardProvider>
      <LurahAuthGuard>{children}</LurahAuthGuard>
    </StaffDashboardProvider>
  )
}

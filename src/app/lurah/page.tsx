'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { useStaffDashboard, PeriodType } from '@/src/features/dashboard/context/StaffDashboardContext'
import {
  DashboardHeader,
  TabRingkasan,
  TabGrafik,
  TabDemografi,
  TabSaran,
  RespondentDetailModal,
} from '@/src/features/dashboard/components'
import {
  IconTrendingUp,
  IconChartBar,
  IconPieChart,
  IconMessageSquare,
  IconX,
  IconActivity,
  IconBookOpen,
} from '@/src/components/icons'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from 'recharts'
import { parseScore } from '@/src/lib/ikm-calculator'

type LurahTabId = 'ringkasan' | 'grafik' | 'demografi' | 'layanan' | 'tren' | 'saran'

export default function LurahDashboardPage() {
  const {
    adminUser,
    loading,
    fetchData,
    handleLogout,
    allResponses,
    derivedStats,
    dashboardPeriod,
    setDashboardPeriod,
    dashboardStartDate,
    setDashboardStartDate,
    dashboardEndDate,
    setDashboardEndDate,
    dashboardFilteredResponses,
    isAuthenticated,
    selectedRespondent,
    setSelectedRespondent,
  } = useStaffDashboard()

  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<LurahTabId>('ringkasan')
  const [activeChartView, setActiveChartView] = useState<'bar' | 'radar'>('bar')
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false)
    }
  }, [])

  const sortedUnsur = useMemo(() => {
    return [...(derivedStats.elements || [])].sort((a, b) => b.ikm - a.ikm)
  }, [derivedStats.elements])

  const highestUnsur = sortedUnsur[0]
  const lowestUnsur = sortedUnsur[sortedUnsur.length - 1]
  const feedbackCount = useMemo(() => {
    return (dashboardFilteredResponses || []).filter((r) => r.saran && r.saran.trim().length > 0).length
  }, [dashboardFilteredResponses])

  const serviceStats = useMemo(() => {
    const map: Record<string, { count: number; sumScore: number }> = {}
    ;(allResponses || []).forEach((r) => {
      const svc = r.jenis_layanan?.trim() || 'Lainnya'
      if (!map[svc]) map[svc] = { count: 0, sumScore: 0 }
    })
    ;(dashboardFilteredResponses || []).forEach((r) => {
      const svc = r.jenis_layanan?.trim() || 'Lainnya'
      const scores = [r.u1, r.u2, r.u3, r.u4, r.u5, r.u6, r.u7, r.u8, r.u9]
        .map((v) => parseScore(v))
        .filter((v): v is number => v !== null && v > 0)
      if (scores.length === 0) return
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      if (!map[svc]) map[svc] = { count: 0, sumScore: 0 }
      map[svc].count += 1
      map[svc].sumScore += avg * 25
    })
    return Object.entries(map)
      .map(([name, val]) => ({
        name,
        count: val.count,
        ikm: val.count > 0 ? val.sumScore / val.count : 0,
      }))
      .sort((a, b) => b.count - a.count)
  }, [allResponses, dashboardFilteredResponses])

  const monthlyTrend = useMemo(() => {
    const map: Record<string, { label: string; count: number; sumScore: number }> = {}
    ;(dashboardFilteredResponses || []).forEach((r) => {
      if (!r.timestamp) return
      const d = new Date(r.timestamp)
      if (Number.isNaN(d.getTime())) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })
      const scores = [r.u1, r.u2, r.u3, r.u4, r.u5, r.u6, r.u7, r.u8, r.u9]
        .map((v) => parseScore(v))
        .filter((v): v is number => v !== null && v > 0)
      if (scores.length === 0) return
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      if (!map[key]) map[key] = { label, count: 0, sumScore: 0 }
      map[key].count += 1
      map[key].sumScore += avg * 25
    })
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({
        bulan: val.label,
        ikm: Number((val.sumScore / val.count).toFixed(2)),
        responden: val.count,
      }))
  }, [dashboardFilteredResponses])

  const navItems: { id: LurahTabId; label: string; icon: any; desc: string }[] = [
    { id: 'ringkasan', label: 'Ringkasan Eksekutif', icon: IconTrendingUp, desc: 'IKM, Mutu & Evaluasi Unsur' },
    { id: 'grafik', label: 'Grafik 9 Unsur', icon: IconChartBar, desc: 'Visualisasi Bar & Radar' },
    { id: 'demografi', label: 'Demografi Responden', icon: IconPieChart, desc: 'Gender, Usia, Pendidikan' },
    { id: 'layanan', label: 'Kinerja Layanan', icon: IconBookOpen, desc: `${serviceStats.length} Jenis Layanan` },
    { id: 'tren', label: 'Tren IKM', icon: IconActivity, desc: 'Perkembangan Bulanan' },
    { id: 'saran', label: 'Aspirasi Warga', icon: IconMessageSquare, desc: `${feedbackCount} Masukan & Tindak Lanjut` },
  ]

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col font-sans text-gray-900">
      <DashboardHeader
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        adminUser={adminUser}
        loading={loading}
        fetchData={() => fetchData(true)}
        handleLogout={handleLogout}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Khusus Role Lurah (Tanpa Menu Operasional Staf) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 bg-white border-r border-gray-200 flex flex-col flex-shrink-0 h-full transition-all duration-300 ease-in-out shadow-lg lg:shadow-none no-print ${
            isSidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-16'
          }`}
        >
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            {isSidebarOpen ? (
              <div className="px-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 font-display">
                  Panel Pimpinan
                </span>
                <p className="text-[11px] text-gray-500">Lurah Lebakgede</p>
              </div>
            ) : (
              <div className="w-full text-center py-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              </div>
            )}
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              title="Tutup Menu"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id)
                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                      setIsSidebarOpen(false)
                    }
                  }}
                  title={!isSidebarOpen ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 border border-teal-200/70 shadow-2xs'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-teal-700' : 'text-gray-400'}`} />
                  {isSidebarOpen && (
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${isActive ? 'text-teal-900' : 'text-gray-700'}`}>
                        {item.label}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate">{item.desc}</p>
                    </div>
                  )}
                </button>
              )
            })}
          </nav>

          {isSidebarOpen && (
            <div className="p-3 border-t border-gray-100 space-y-2 bg-slate-50/70">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Filter Periode
              </label>
              <select
                value={dashboardPeriod}
                onChange={(e) => setDashboardPeriod(e.target.value as PeriodType)}
                className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="all">Semua Periode</option>
                <option value="tw1">Triwulan I (Jan–Mar)</option>
                <option value="tw2">Triwulan II (Apr–Jun)</option>
                <option value="tw3">Triwulan III (Jul–Sep)</option>
                <option value="tw4">Triwulan IV (Okt–Des)</option>
                <option value="sem1">Semester I</option>
                <option value="sem2">Semester II</option>
                <option value="1y">1 Tahun Terakhir</option>
                <option value="custom">Rentang Kustom</option>
              </select>

              {dashboardPeriod === 'custom' && (
                <div className="space-y-1.5 pt-1">
                  <input
                    type="date"
                    value={dashboardStartDate}
                    onChange={(e) => setDashboardStartDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-[11px]"
                  />
                  <input
                    type="date"
                    value={dashboardEndDate}
                    onChange={(e) => setDashboardEndDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-[11px]"
                  />
                </div>
              )}

              <p className="text-[10px] text-gray-500">
                Menampilkan <span className="font-bold text-teal-700">{dashboardFilteredResponses.length}</span> dari{' '}
                {allResponses.length} responden
              </p>
            </div>
          )}
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {activeTab === 'ringkasan' && (
              <>
                {/* Sorotan Evaluasi Pimpinan */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 shadow-xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Unsur Tertinggi
                    </span>
                    <p className="text-xl font-extrabold text-gray-900 mt-1 font-display">
                      {highestUnsur ? highestUnsur.ikm.toFixed(2) : '0.00'}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5 truncate">
                      {highestUnsur ? `${highestUnsur.label} — ${highestUnsur.name}` : '-'}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl p-4 border border-amber-200/80 shadow-xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                      Perlu Evaluasi (Terendah)
                    </span>
                    <p className="text-xl font-extrabold text-gray-900 mt-1 font-display">
                      {lowestUnsur ? lowestUnsur.ikm.toFixed(2) : '0.00'}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5 truncate">
                      {lowestUnsur ? `${lowestUnsur.label} — ${lowestUnsur.name}` : '-'}
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveTab('saran')}
                    className="bg-white rounded-2xl p-4 border border-teal-200/80 shadow-xs text-left hover:bg-teal-50/40 transition cursor-pointer"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      Aspirasi Warga Masuk
                    </span>
                    <p className="text-xl font-extrabold text-gray-900 mt-1 font-display">
                      {feedbackCount} Masukan
                    </p>
                    <p className="text-xs text-teal-700 font-semibold mt-0.5">
                      Klik untuk lihat kritik & saran →
                    </p>
                  </button>
                </div>

                <TabRingkasan
                  derivedStats={derivedStats}
                  dashboardPeriod={dashboardPeriod}
                  isAuthenticated={isAuthenticated}
                  setIsLoginModalOpen={() => {}}
                  setActiveTab={(tab) => {
                    if (tab === 'grafik' || tab === 'demografi' || tab === 'saran') {
                      setActiveTab(tab)
                    }
                  }}
                />
              </>
            )}

            {activeTab === 'grafik' && (
              <TabGrafik
                derivedStats={derivedStats}
                activeChartView={activeChartView}
                setActiveChartView={setActiveChartView}
                isMounted={isMounted}
              />
            )}

            {activeTab === 'demografi' && (
              <TabDemografi derivedStats={derivedStats} />
            )}

            {activeTab === 'layanan' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-base font-bold text-gray-900 font-display">
                    Kinerja per Jenis Layanan
                  </h2>
                  <p className="text-xs text-gray-500">
                    Perbandingan jumlah responden dan nilai IKM konversi untuk setiap jenis layanan
                  </p>
                </div>
                <div className="divide-y divide-gray-100">
                  {serviceStats.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-10">
                      Belum ada data layanan pada periode ini.
                    </p>
                  ) : (
                    serviceStats.map((svc) => (
                      <div key={svc.name} className="px-6 py-4 flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <p className="text-sm font-bold text-gray-800 truncate">{svc.name}</p>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className="text-xs text-gray-500">{svc.count} responden</span>
                              <span className="text-sm font-extrabold text-teal-700">
                                {svc.ikm.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(0, svc.ikm))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tren' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900 font-display">
                    Tren Perkembangan IKM Bulanan
                  </h2>
                  <p className="text-xs text-gray-500">
                    Pergerakan nilai IKM konversi (skala 0–100) berdasarkan bulan pengisian survei
                  </p>
                </div>
                {monthlyTrend.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-12">
                    Belum ada data tren bulanan pada periode ini.
                  </p>
                ) : (
                  <div className="h-80 w-full">
                    {isMounted && (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={monthlyTrend} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#475569' }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                          <RechartsTooltip />
                          <Line
                            type="monotone"
                            dataKey="ikm"
                            name="Nilai IKM"
                            stroke="#0f766e"
                            strokeWidth={3}
                            dot={{ r: 5, fill: '#10b981' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'saran' && (
              <TabSaran
                allResponses={allResponses}
                filteredResponses={dashboardFilteredResponses}
                setSelectedRespondent={setSelectedRespondent}
              />
            )}
          </div>
        </main>
      </div>

      {selectedRespondent && (
        <RespondentDetailModal
          selectedRespondent={selectedRespondent}
          onClose={() => setSelectedRespondent(null)}
        />
      )}
    </div>
  )
}

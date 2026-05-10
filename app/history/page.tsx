'use client'

import { useEffect, useState } from 'react'
import type { TranslationRow } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export default function HistoryPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [history, setHistory] = useState<TranslationRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading) {
      if (user && profile && (profile.plan === 'pro' || profile.plan === 'max')) {
        fetchHistory(user.id)
      } else {
        setHistory([])
        setLoading(false)
      }
    }
  }, [user, authLoading, profile])

  const fetchHistory = async (userId: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/history?userId=${userId}`)
      const data = await res.json()
      setHistory(data.history || [])
    } catch {
      console.error('Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!user) return
    await fetch(`/api/history?id=${id}&userId=${user.id}`, { method: 'DELETE' })
    setHistory((prev) => prev.filter((h) => h.id !== id))
  }

  if (!authLoading && (!profile || profile.plan === 'free')) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center max-w-sm w-full">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">เฉพาะ Pro / Max</h2>
          <p className="text-slate-500 text-sm mb-6">แพลนฟรีไม่สามารถดูประวัติการแปลย้อนหลังได้ กรุณาอัปเกรดเพื่อปลดล็อกฟีเจอร์นี้</p>
          <div className="space-y-3">
            <a href="/upgrade" className="block w-full bg-violet-600 hover:bg-violet-700 text-white font-bold py-3 rounded-xl transition-colors">
              อัปเกรดแพลน
            </a>
            <a href="/" className="block w-full text-slate-500 hover:text-slate-700 font-semibold py-2 text-sm transition-colors">
              กลับหน้าหลัก
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-violet-600 rounded-lg flex items-center justify-center text-white text-sm font-black">E</div>
            <span className="font-black text-slate-900 tracking-tight">Eng<span className="text-violet-600">Learn</span></span>
          </a>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 pb-20">
        <div className="mb-4">
          <h1 className="text-xl font-black text-slate-900">🕒 ประวัติการแปล</h1>
          <p className="text-slate-400 text-xs mt-0.5">50 รายการล่าสุด</p>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-100 rounded-2xl h-24" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📭</div>
            <h2 className="text-lg font-bold text-slate-600 mb-2">ยังไม่มีประวัติ</h2>
            <p className="text-slate-400 text-sm mb-4">กลับไปแปลประโยคได้เลย</p>
            <a href="/" className="inline-block bg-violet-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-violet-700 transition-colors">
              ไปแปลเลย →
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item) => {
              const date = new Date(item.created_at).toLocaleDateString('th-TH', { 
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
              })
              const isImage = item.input_text.startsWith('[IMAGE]')
              const rawInput = item.input_text.replace('[IMAGE] ', '')
              
              return (
                <div key={item.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{isImage ? '📸' : '📝'}</span>
                      <span className="text-xs font-semibold text-slate-500">{date}</span>
                    </div>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-slate-300 hover:text-red-400 transition-colors px-1"
                      title="ลบรายการนี้"
                    >
                      🗑️
                    </button>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {rawInput}
                    </p>
                    <div className="bg-violet-50 rounded-lg p-3">
                      <p className="text-sm font-bold text-violet-900 mb-1">
                        {item.output_json.original_en || item.output_json.translation}
                      </p>
                      {item.output_json.reading_th && (
                        <p className="text-xs text-violet-600/80 font-medium mb-1">
                          ({item.output_json.reading_th})
                        </p>
                      )}
                      {(item.output_json.original_en && item.output_json.original_en !== item.output_json.translation) && (
                        <p className="text-xs text-slate-600 pt-1 border-t border-violet-100/50">
                          {item.output_json.translation}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

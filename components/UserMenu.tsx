'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import type { Plan } from '@/lib/supabase'

const PLAN_LABEL: Record<Plan, string> = { free: 'Free', pro: 'Pro ⭐', max: 'Max 🚀' }
const PLAN_COLOR: Record<Plan, string> = {
  free: 'bg-slate-100 text-slate-600',
  pro: 'bg-violet-100 text-violet-700',
  max: 'bg-amber-100 text-amber-700',
}

export default function UserMenu() {
  const { user, profile, loading, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const plan: Plan = profile?.plan ?? 'free'

  if (loading) {
    return <div className="w-24 h-8 bg-slate-100 rounded-lg animate-pulse" />
  }

  return (
    <div className="flex items-center gap-2">
      {/* Package button */}
      <button
        onClick={() => router.push('/upgrade')}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-violet-600 hover:bg-violet-50 rounded-lg transition-colors border border-violet-200"
      >
        ✨ Package
      </button>

      {user ? (
        /* ── Logged in ── */
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 rounded-xl transition-colors"
          >
            {/* Plan badge */}
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${PLAN_COLOR[plan]}`}>
              {PLAN_LABEL[plan]}
            </span>
            {/* Avatar */}
            <div className="w-7 h-7 bg-violet-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {user.email?.[0].toUpperCase()}
            </div>
          </button>

          {/* Dropdown */}
          {open && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden z-50">
              {/* User info */}
              <div className="px-4 py-3 border-b border-slate-50">
                <p className="text-xs text-slate-400">เข้าสู่ระบบด้วย</p>
                <p className="text-sm font-semibold text-slate-800 truncate">{user.email}</p>
              </div>

              {/* Plan status + Usage + Expiry — compact info card */}
              {profile && (
                <div className="mx-3 my-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100">
                  {/* Top row: plan badge + expiry */}
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${PLAN_COLOR[plan]}`}>
                      {PLAN_LABEL[plan]}
                    </span>
                    {plan !== 'free' && profile.plan_expires_at && (() => {
                      const days = Math.ceil((new Date(profile.plan_expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                      return (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${days <= 3 ? 'bg-red-100 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
                          📅 เหลือ {days} วัน
                        </span>
                      )
                    })()}
                  </div>

                  {/* Text Usage bar */}
                  {(() => {
                    const limit = plan === 'max' ? 300 : plan === 'pro' ? 100 : 5
                    const pct = Math.min((profile.usage_today / limit) * 100, 100)
                    return (
                      <div className="mb-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] text-slate-400">📝 แปลข้อความ</span>
                          <span className="text-[11px] font-bold text-slate-600">{profile.usage_today}<span className="text-slate-400 font-normal">/{limit}</span></span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-red-400' : pct >= 70 ? 'bg-amber-400' : 'bg-violet-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })()}

                  {/* Image Usage bar */}
                  {plan !== 'free' && (() => {
                    const imgLimit = plan === 'max' ? 50 : 20
                    const imgPct = Math.min(((profile.image_today || 0) / imgLimit) * 100, 100)
                    return (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] text-slate-400">📸 แปลรูปภาพ</span>
                          <span className="text-[11px] font-bold text-slate-600">{profile.image_today || 0}<span className="text-slate-400 font-normal">/{imgLimit}</span></span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${imgPct >= 90 ? 'bg-red-400' : imgPct >= 70 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                            style={{ width: `${imgPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* Menu items */}
              <div className="p-1.5 space-y-0.5">
                <button
                  onClick={() => { router.push('/vocab'); setOpen(false) }}
                  className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors flex items-center gap-2"
                >
                  📚 สมุดศัพท์
                </button>
                {(plan === 'pro' || plan === 'max') && (
                  <button
                    onClick={() => { router.push('/history'); setOpen(false) }}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors flex items-center gap-2"
                  >
                    🕒 ประวัติการแปล
                  </button>
                )}
                {plan === 'free' && (
                  <button
                    onClick={() => { router.push('/upgrade'); setOpen(false) }}
                    className="w-full text-left px-3 py-2 text-sm text-violet-600 font-semibold hover:bg-violet-50 rounded-xl transition-colors flex items-center gap-2"
                  >
                    ✨ อัปเกรดแพลน
                  </button>
                )}
                <button
                  onClick={signOut}
                  className="w-full text-left px-3 py-2 text-sm text-slate-500 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors flex items-center gap-2"
                >
                  🚪 ออกจากระบบ
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ── Not logged in ── */
        <button
          onClick={() => router.push('/auth')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl transition-colors active:scale-95"
        >
          🔑 เข้าสู่ระบบ
        </button>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export default function UpgradeSuccessPage() {
  const router = useRouter()
  const { profile, refreshProfile } = useAuth()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Poll the profile to see if the webhook has updated the plan
    const interval = setInterval(async () => {
      await refreshProfile()
    }, 2000)

    // Stop checking after 10 seconds (5 tries) just to be safe, 
    // or stop if we detect they are not free anymore
    const timeout = setTimeout(() => {
      clearInterval(interval)
      setChecking(false)
    }, 10000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [refreshProfile])

  useEffect(() => {
    if (profile && profile.plan !== 'free') {
      setChecking(false)
      setTimeout(() => router.push('/'), 3000)
    }
  }, [profile, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center max-w-sm w-full animate-in zoom-in duration-500">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-2xl font-black text-slate-900 mb-2">ชำระเงินสำเร็จ!</h1>
        
        {checking ? (
          <div className="flex flex-col items-center gap-2 mt-4 text-violet-600">
            <span className="w-6 h-6 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
            <p className="text-sm font-semibold">กำลังตรวจสอบข้อมูลกับธนาคาร...</p>
          </div>
        ) : (
          <>
            <p className="text-slate-500 text-sm mb-6">ระบบได้ทำการอัปเกรดแพลนให้คุณเรียบร้อยแล้ว</p>
            <button
              onClick={() => router.push('/')}
              className="w-full bg-violet-600 text-white font-bold py-3.5 rounded-xl hover:bg-violet-700 transition-all active:scale-95"
            >
              เริ่มเรียนกันเลย! 🚀
            </button>
            <p className="text-xs text-slate-400 mt-4">กำลังพากลับหน้าหลักอัตโนมัติ...</p>
          </>
        )}
      </div>
    </div>
  )
}

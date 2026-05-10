'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

function AuthForm() {
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const { signIn, signUp, user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/'
  const plan = searchParams.get('plan')

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const dest = plan ? `/upgrade?plan=${plan}` : redirectTo
      router.replace(dest)
    }
  }, [user, router, redirectTo, plan])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!email || !password) { setError('กรุณากรอก Email และรหัสผ่าน'); return }
    if (password.length < 6) { setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'); return }
    if (tab === 'register' && password !== confirmPassword) { setError('รหัสผ่านไม่ตรงกัน'); return }

    setLoading(true)
    try {
      if (tab === 'login') {
        const { error: err } = await signIn(email, password)
        if (err) { setError(translateError(err)); return }
        // onAuthStateChange will trigger redirect via useEffect
      } else {
        const { error: err } = await signUp(email, password)
        if (err) { setError(translateError(err)); return }
        setSuccess('สมัครสำเร็จ! กรุณาตรวจสอบ Email เพื่อยืนยันบัญชี แล้วกลับมา Login')
        setTab('login')
      }
    } finally {
      setLoading(false)
    }
  }

  const translateError = (msg: string) => {
    if (msg.includes('Invalid login')) return 'Email หรือรหัสผ่านไม่ถูกต้อง'
    if (msg.includes('already registered')) return 'Email นี้มีบัญชีแล้ว กรุณา Login'
    if (msg.includes('Email not confirmed')) return 'กรุณายืนยัน Email ก่อน Login'
    return msg
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center text-white text-lg font-black">E</div>
            <span className="text-2xl font-black text-slate-900">Eng<span className="text-violet-600">Learn</span></span>
          </div>
          <p className="text-slate-500 text-sm">แปลแล้วสอนด้วย — ไม่ใช่แค่แปล</p>
          {plan && (
            <div className="mt-3 inline-block bg-violet-100 text-violet-700 text-xs font-bold px-3 py-1.5 rounded-full">
              ✨ กำลังอัปเกรดแพลน {plan.toUpperCase()}
            </div>
          )}
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100">
            {(['login', 'register'] as const).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(''); setSuccess('') }}
                className={`flex-1 py-3 text-sm font-bold transition-colors ${
                  tab === t ? 'text-violet-700 bg-violet-50 border-b-2 border-violet-500' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {t === 'login' ? '🔑 เข้าสู่ระบบ' : '✍️ สมัครสมาชิก'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all"
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">รหัสผ่าน</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {/* Confirm password (register only) */}
            {tab === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">ยืนยันรหัสผ่าน</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="พิมพ์รหัสผ่านอีกครั้ง"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all"
                  autoComplete="new-password"
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-red-600 text-xs font-medium">
                ⚠️ {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-green-700 text-xs font-medium">
                ✅ {success}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              {loading ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> กำลังดำเนินการ...</>
              ) : (
                tab === 'login' ? '🔑 เข้าสู่ระบบ' : '✍️ สมัครสมาชิก'
              )}
            </button>

            {/* Switch tab */}
            <p className="text-center text-xs text-slate-400">
              {tab === 'login' ? 'ยังไม่มีบัญชี?' : 'มีบัญชีแล้ว?'}{' '}
              <button
                type="button"
                onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); setSuccess('') }}
                className="text-violet-600 font-semibold hover:underline"
              >
                {tab === 'login' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
              </button>
            </p>
          </form>
        </div>

        <button onClick={() => router.push('/')} className="mt-4 w-full text-center text-xs text-slate-400 hover:text-slate-600 py-2">
          ← กลับหน้าหลัก
        </button>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  )
}

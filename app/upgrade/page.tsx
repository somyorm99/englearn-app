'use client'

import { useState, Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Script from 'next/script'
import { useAuth } from '@/contexts/AuthContext'

const PLANS = [
  {
    id: 'free' as const,
    name: 'ฟรี',
    price: 0,
    priceLabel: 'ฟรี',
    color: 'border-slate-200',
    badge: '',
    features: ['5 ครั้ง/วัน', 'แปล + Grammar ครบ 7 ส่วน', 'ไม่รองรับ OCR รูป', 'มีโฆษณา'],
    disabled: true,
    cta: 'แพลนปัจจุบัน',
  },
  {
    id: 'pro' as const,
    name: 'Pro',
    price: 179,
    priceLabel: '179',
    color: 'border-violet-400',
    badge: '⭐ แนะนำ',
    features: ['100 ครั้ง/วัน', 'OCR จากรูปภาพ 20 รูป/วัน', 'บันทึกคำศัพท์ไม่จำกัด', 'สมุดศัพท์ + Quiz', 'ประวัติการแปล', 'ไม่มีโฆษณา'],
    disabled: false,
    cta: 'อัปเกรด Pro',
  },
  {
    id: 'max' as const,
    name: 'Max',
    price: 349,
    priceLabel: '349',
    color: 'border-amber-400',
    badge: '🚀 สูงสุด',
    features: ['300 ครั้ง/วัน', 'OCR จากรูปภาพ 50 รูป/วัน', 'แปล paragraph ยาว', 'ทุกฟีเจอร์ Pro', 'Priority support'],
    disabled: false,
    cta: 'อัปเกรด Max',
  },
]

type PaymentMethod = 'promptpay' | 'mobile_banking' | 'credit_card'

function UpgradeContent() {
  const { user, profile, refreshProfile } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselected = searchParams.get('plan') as 'pro' | 'max' | null

  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'max' | null>(preselected)
  const [showPayment, setShowPayment] = useState(!!preselected && !!user)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('promptpay')

  // Payment states
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  const [paySuccess, setPaySuccess] = useState(false)
  
  // PromptPay state
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)

  // Mobile Banking state
  const [selectedBank, setSelectedBank] = useState('kbank')

  // Credit Card state
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [cardName, setCardName] = useState('')

  const currentPlan = profile?.plan ?? 'free'

  const handleSelectPlan = (planId: 'pro' | 'max') => {
    if (!user) {
      router.push(`/auth?plan=${planId}&redirect=/upgrade`)
      return
    }
    setSelectedPlan(planId)
    setShowPayment(true)
    setTimeout(() => document.getElementById('payment-form')?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  // Poll for plan upgrade (for PromptPay)
  useEffect(() => {
    if (!qrCodeUrl || paySuccess || !selectedPlan || paymentMethod !== 'promptpay') return

    const interval = setInterval(async () => {
      await refreshProfile()
    }, 3000)

    return () => clearInterval(interval)
  }, [qrCodeUrl, paySuccess, selectedPlan, paymentMethod, refreshProfile])

  // Check if profile plan has been upgraded by webhook
  useEffect(() => {
    if (qrCodeUrl && profile?.plan === selectedPlan && !paySuccess) {
      setPaySuccess(true)
      setTimeout(() => router.push('/'), 2500)
    }
  }, [profile?.plan, selectedPlan, qrCodeUrl, paySuccess, router])

  const handlePromptPay = async (planPrice: number) => {
    try {
      const res = await fetch('/api/payment/promptpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan, userId: user!.id, amount: planPrice }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setQrCodeUrl(data.qrCodeUrl)
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'สร้าง QR Code ล้มเหลว')
    }
  }

  const handleMobileBanking = async (planPrice: number) => {
    try {
      const res = await fetch('/api/payment/mobilebanking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan, userId: user!.id, amount: planPrice, bank: selectedBank }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      // Redirect to bank app
      window.location.href = data.authorizeUri
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'เชื่อมต่อแอปธนาคารล้มเหลว')
    }
  }

  const handleCreditCard = async (planPrice: number) => {
    return new Promise<void>((resolve, reject) => {
      // @ts-expect-error window.Omise is dynamically loaded
      if (typeof window.Omise === 'undefined') {
        reject(new Error('Omise script failed to load'))
        return
      }

      const [expMonth, expYear] = expiry.split('/')
      if (!expMonth || !expYear) {
        reject(new Error('กรุณากรอกวันหมดอายุให้ถูกต้อง (MM/YY)'))
        return
      }

      // @ts-expect-error window.Omise is dynamically loaded
      window.Omise.setPublicKey(process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY || 'pkey_test_123') // Replace with real logic if needed
      
      const card = {
        name: cardName,
        number: cardNumber.replace(/\s/g, ''),
        expiration_month: parseInt(expMonth, 10),
        expiration_year: parseInt(`20${expYear}`, 10),
        security_code: cvv
      }

      // @ts-expect-error window.Omise is dynamically loaded
      window.Omise.createToken('card', card, async (statusCode: number, response: { id: string; message?: string }) => {
        if (statusCode !== 200) {
          reject(new Error(response.message || 'ข้อมูลบัตรไม่ถูกต้อง'))
          return
        }

        try {
          const res = await fetch('/api/payment/creditcard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: selectedPlan, userId: user!.id, amount: planPrice, token: response.id }),
          })
          const data = await res.json()
          if (!res.ok) throw new Error(data.error)
          
          if (data.authorizeUri) {
            window.location.href = data.authorizeUri
          } else {
            setPaySuccess(true)
            await refreshProfile()
            setTimeout(() => router.push('/'), 2500)
            resolve()
          }
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Payment failed'))
        }
      })
    })
  }

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedPlan) return
    const planObj = PLANS.find(p => p.id === selectedPlan)
    if (!planObj) return

    setPayError('')
    setPaying(true)

    try {
      if (paymentMethod === 'promptpay') await handlePromptPay(planObj.price)
      else if (paymentMethod === 'mobile_banking') await handleMobileBanking(planObj.price)
      else if (paymentMethod === 'credit_card') await handleCreditCard(planObj.price)
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'การชำระเงินล้มเหลว')
    } finally {
      setPaying(false)
    }
  }

  const formatCard = (val: string) => val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
  const formatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4)
    return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
  }

  const plan = selectedPlan ? PLANS.find(p => p.id === selectedPlan) : null

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50">
      <Script src="https://cdn.omise.co/omise.js" strategy="lazyOnload" />
      
      {/* Header */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-slate-400 hover:text-slate-600 text-sm">← กลับ</button>
          <span className="font-black text-slate-900">Eng<span className="text-violet-600">Learn</span></span>
          <span className="text-slate-300">—</span>
          <span className="text-sm text-slate-600 font-semibold">เลือกแพลน</span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 pb-20">
        {/* Hero */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-slate-900 mb-2">เลือกแพลนที่เหมาะกับคุณ</h1>
          <p className="text-slate-500 text-sm">ยกเลิกได้ตลอด — ไม่มีสัญญาผูกมัด</p>
        </div>

        {/* Plan cards */}
        <div className="space-y-4 mb-8">
          {PLANS.map((p) => {
            const isCurrent = currentPlan === p.id
            const isSelected = selectedPlan === p.id
            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border-2 transition-all ${
                  isSelected ? 'border-violet-500 shadow-md shadow-violet-100' :
                  isCurrent ? 'border-green-300' : p.color
                }`}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-slate-900">{p.name}</h3>
                        {p.badge && <span className="text-xs bg-violet-100 text-violet-700 font-bold px-2 py-0.5 rounded-full">{p.badge}</span>}
                        {isCurrent && <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">✓ ใช้อยู่</span>}
                      </div>
                      <div className="flex items-baseline gap-1 mt-1">
                        {p.price === 0 ? (
                          <span className="text-2xl font-black text-slate-700">ฟรี</span>
                        ) : (
                          <>
                            <span className="text-2xl font-black text-slate-900">฿{p.priceLabel}</span>
                            <span className="text-slate-400 text-xs">/เดือน</span>
                          </>
                        )}
                      </div>
                    </div>
                    {!p.disabled && !isCurrent && (
                      <button
                        onClick={() => handleSelectPlan(p.id as 'pro' | 'max')}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                          isSelected
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-violet-100 hover:text-violet-700'
                        }`}
                      >
                        {isSelected ? '✓ เลือกแล้ว' : p.cta}
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                        <span className="text-violet-400 text-xs">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>

        {/* Payment form */}
        {showPayment && plan && user && !paySuccess && (
          <div id="payment-form" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-50 bg-violet-50">
              <h2 className="font-black text-slate-900">💳 ชำระเงิน — {plan.name}</h2>
              <p className="text-violet-600 text-sm font-semibold mt-0.5">฿{plan.priceLabel}/เดือน</p>
            </div>
            
            {/* Payment Method Tabs */}
            <div className="flex p-2 bg-slate-50 border-b border-slate-100">
              {(['promptpay', 'mobile_banking', 'credit_card'] as PaymentMethod[]).map(method => (
                <button
                  key={method}
                  type="button"
                  onClick={() => { setPaymentMethod(method); setPayError(''); setQrCodeUrl(null); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                    paymentMethod === method 
                      ? 'bg-white text-violet-700 shadow-sm border border-slate-200' 
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {method === 'promptpay' && '📱 QR Code'}
                  {method === 'mobile_banking' && '🏦 แอปธนาคาร'}
                  {method === 'credit_card' && '💳 บัตรเครดิต'}
                </button>
              ))}
            </div>

            <div className="p-5">
              {payError && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-red-600 text-xs mb-4 text-center">
                  ⚠️ {payError}
                </div>
              )}

              {/* QR Code UI */}
              {paymentMethod === 'promptpay' && (
                <div className="flex flex-col items-center">
                  {!qrCodeUrl ? (
                    <button onClick={handlePay} disabled={paying}
                      className="w-full py-3.5 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2">
                      {paying ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> กำลังสร้าง QR...</> : `สแกนจ่ายด้วย PromptPay (฿${plan.priceLabel})`}
                    </button>
                  ) : (
                    <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                      <div className="bg-white p-3 rounded-2xl border-2 border-violet-100 shadow-sm mb-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={qrCodeUrl} alt="PromptPay QR Code" className="w-48 h-48 object-contain" />
                      </div>
                      <div className="flex items-center gap-2 text-violet-600 text-sm font-bold bg-violet-50 px-4 py-2 rounded-full">
                        <span className="w-3 h-3 bg-violet-500 rounded-full animate-pulse" />
                        กำลังรอการชำระเงิน...
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Mobile Banking UI */}
              {paymentMethod === 'mobile_banking' && (
                <form onSubmit={handlePay} className="space-y-4">
                  <p className="text-xs text-slate-500 font-semibold mb-2">เลือกแอปธนาคารที่ต้องการ:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'kbank', name: 'K PLUS', color: 'bg-green-500' },
                      { id: 'scb', name: 'SCB EASY', color: 'bg-purple-600' },
                      { id: 'bay', name: 'KMA', color: 'bg-yellow-500' },
                      { id: 'bbl', name: 'Bualuang', color: 'bg-blue-800' },
                      { id: 'ktb', name: 'Krungthai', color: 'bg-sky-500' },
                    ].map(bank => (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank.id)}
                        className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                          selectedBank === bank.id ? 'border-violet-500 bg-violet-50' : 'border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-md ${bank.color} flex items-center justify-center text-white text-[10px] font-bold`}>
                          {bank.name[0]}
                        </div>
                        <span className={`text-xs font-bold ${selectedBank === bank.id ? 'text-violet-700' : 'text-slate-700'}`}>
                          {bank.name}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button type="submit" disabled={paying}
                    className="w-full py-3.5 mt-4 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2">
                    {paying ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> กำลังเชื่อมต่อ...</> : `เปิดแอปธนาคารจ่าย (฿${plan.priceLabel})`}
                  </button>
                </form>
              )}

              {/* Credit Card UI */}
              {paymentMethod === 'credit_card' && (
                <form onSubmit={handlePay} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">ชื่อบนบัตร</label>
                    <input value={cardName} onChange={e => setCardName(e.target.value)} placeholder="SOMCHAI JAIDEE" required
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 uppercase" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">หมายเลขบัตร</label>
                    <input value={cardNumber} onChange={e => setCardNumber(formatCard(e.target.value))} required
                      placeholder="4242 4242 4242 4242" maxLength={19}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 font-mono" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">วันหมดอายุ (MM/YY)</label>
                      <input value={expiry} onChange={e => setExpiry(formatExpiry(e.target.value))} required
                        placeholder="MM/YY" maxLength={5}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">CVV</label>
                      <input value={cvv} onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))} required
                        placeholder="123" maxLength={3} type="password"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 font-mono" />
                    </div>
                  </div>
                  <button type="submit" disabled={paying || !cardNumber || !expiry || !cvv || !cardName}
                    className="w-full py-3.5 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2">
                    {paying ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> กำลังชำระ...</> : `🔒 ชำระด้วยบัตร (฿${plan.priceLabel})`}
                  </button>
                </form>
              )}

              <p className="text-center text-xs text-slate-400 mt-5">🔒 ปลอดภัยด้วย Omise (Opn Payments)</p>
            </div>
          </div>
        )}

        {/* Success */}
        {paySuccess && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-8 text-center">
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="text-xl font-black text-green-800 mb-1">ชำระเงินสำเร็จ!</h2>
            <p className="text-green-600 text-sm">อัปเกรดเป็น {plan?.name} เรียบร้อย กำลังพาไปหน้าหลัก...</p>
          </div>
        )}
      </main>
    </div>
  )
}

export default function UpgradePage() {
  return <Suspense><UpgradeContent /></Suspense>
}

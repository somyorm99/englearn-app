'use client'

import { useState } from 'react'
import TranslateBox from '@/components/TranslateBox'
import GrammarPanel from '@/components/GrammarPanel'
import VocabCard from '@/components/VocabCard'
import UserMenu from '@/components/UserMenu'
import { useAuth } from '@/contexts/AuthContext'
import type { TranslationResult } from '@/lib/supabase'

export default function HomePage() {
  const { user, refreshProfile } = useAuth()
  const DEMO_USER_ID = user?.id
  const [result, setResult] = useState<TranslationResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [savedWords, setSavedWords] = useState<string[]>([])
  const [showGuestModal, setShowGuestModal] = useState(false)

  // ── Text translation ──────────────────────────────────────
  const handleTranslate = async (text: string) => {
    setIsLoading(true)
    setError(null)
    setInputText(text)
    setImagePreviewUrl(null)

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (DEMO_USER_ID) headers['x-user-id'] = DEMO_USER_ID

      const res = await fetch('/api/translate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ text, userId: DEMO_USER_ID }),
      })

      const data = await res.json()
      if (res.status === 429) {
        if (data.error === 'guest_limit') { setShowGuestModal(true); return }
        const resetDate = data.reset_at
          ? new Date(data.reset_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
          : 'เที่ยงคืน'
        setError(`${data.message} (รีเซ็ตเวลา ${resetDate})`)
        return
      }
      if (!res.ok) { setError(data.error || 'เกิดข้อผิดพลาด กรุณาลองใหม่'); return }

      setResult(data.data)
      setSavedWords([])  // reset saved badges for new result
      if (DEMO_USER_ID) refreshProfile()  // update usage counter in menu
      setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch {
      setError('ไม่สามารถเชื่อมต่อได้ กรุณาตรวจสอบอินเทอร์เน็ต')
    } finally {
      setIsLoading(false)
    }
  }

  // ── Image (OCR) translation ───────────────────────────────
  const handleTranslateImage = async (file: File) => {
    setIsLoading(true)
    setError(null)
    setInputText('')
    setImagePreviewUrl(URL.createObjectURL(file))

    try {
      const form = new FormData()
      form.append('image', file)
      if (DEMO_USER_ID) form.append('userId', DEMO_USER_ID)

      const headers: Record<string, string> = {}
      if (DEMO_USER_ID) headers['x-user-id'] = DEMO_USER_ID

      const res = await fetch('/api/translate', { method: 'POST', headers, body: form })
      const data = await res.json()

      if (res.status === 429) {
        if (data.error === 'guest_limit') { setShowGuestModal(true); return }
        const resetDate = data.reset_at
          ? new Date(data.reset_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
          : 'เที่ยงคืน'
        setError(`${data.message} (รีเซ็ตเวลา ${resetDate})`)
        return
      }
      if (!res.ok) { setError(data.error || 'ไม่สามารถอ่านรูปได้ กรุณาลองใหม่'); return }

      setInputText(data.extractedText || '')
      setResult(data.data)
      setSavedWords([])  // reset saved badges for new result
      if (DEMO_USER_ID) refreshProfile()  // update usage counter in menu
      setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch {
      setError('ไม่สามารถเชื่อมต่อได้ กรุณาตรวจสอบอินเทอร์เน็ต')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50">

      {/* Guest Limit Modal */}
      {showGuestModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowGuestModal(false)}>
          <div className="bg-white rounded-3xl shadow-2xl p-7 max-w-sm w-full text-center" onClick={e => e.stopPropagation()}>
            <div className="text-5xl mb-3">🎓</div>
            <h2 className="text-xl font-black text-slate-900 mb-1">ทดลองใช้ครบ 3 ครั้งแล้ว!</h2>
            <p className="text-slate-500 text-sm mb-5 leading-relaxed">
              สมัครบัญชีฟรีเพื่อแปลได้ <span className="font-bold text-violet-600">10 ครั้ง/วัน</span><br />
              หรืออัปเกรด Pro เพื่อใช้ได้ <span className="font-bold text-violet-600">100 ครั้ง/วัน</span>
            </p>
            <a href="/auth" className="block w-full bg-violet-600 hover:bg-violet-700 text-white font-bold py-3 rounded-2xl text-sm transition-colors mb-2">
              🔑 สมัครฟรี / เข้าสู่ระบบ
            </a>
            <button onClick={() => setShowGuestModal(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
              ปิด
            </button>
          </div>
        </div>
      )}
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="EngLearn Logo" className="w-8 h-8 object-contain" />
            <span className="font-black text-slate-900 tracking-tight">Eng<span className="text-violet-600">Learn</span></span>
          </div>
          <nav className="flex items-center gap-1">
            <UserMenu />
          </nav>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pb-20">
        {/* Hero */}
        <div className="pt-6 pb-4 text-center">
          <h1 className="text-2xl font-black text-slate-900 leading-tight mb-1">แปลแล้วสอนด้วย 🎓</h1>
          <p className="text-slate-500 text-sm">พิมพ์ข้อความ หรือ 📸 แคปซับหนัง/ซีรีส์มาเรียน</p>
          {!user && (
            <p className="text-xs text-slate-400 mt-1">เข้าสู่ระบบเพื่อบันทึกคำศัพท์และประวัติการแปล</p>
          )}
        </div>

        {/* TranslateBox */}
        <TranslateBox onTranslate={handleTranslate} onTranslateImage={handleTranslateImage} isLoading={isLoading} />

        {/* Error */}
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="text-red-700 text-sm font-semibold">เกิดข้อผิดพลาด</p>
              <p className="text-red-600 text-sm mt-0.5">{error}</p>
              {error.includes('ครบ') && (
                <a href="/upgrade" className="inline-block mt-2 text-xs font-bold text-violet-600 underline">อัปเกรดเป็น Pro →</a>
              )}
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {isLoading && (
          <div className="mt-6 space-y-4 animate-pulse">
            {imagePreviewUrl && (
              <div className="bg-slate-100 rounded-2xl p-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagePreviewUrl} alt="uploading" className="w-16 h-16 object-cover rounded-lg opacity-60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            )}
            {[80, 120, 100, 80].map((h, i) => (
              <div key={i} className="bg-slate-100 rounded-2xl" style={{ height: h }} />
            ))}
          </div>
        )}

        {/* Results */}
        {result && !isLoading && (
          <div id="results" className="mt-6 space-y-4">

            {/* Section 1: Translation */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-4 pt-3 pb-1 border-b border-slate-50 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">1 · คำแปล</span>
                <button
                  onClick={() => {
                    if ('speechSynthesis' in window) {
                      window.speechSynthesis.cancel() // Stop any previous playing
                      const utterance = new SpeechSynthesisUtterance(result.original_en || result.translation)
                      utterance.lang = 'en-US'
                      utterance.rate = 0.85 // Slightly slower for clearer pronunciation
                      utterance.volume = 1.0 // Max volume
                      
                      const voices = window.speechSynthesis.getVoices()
                      // Try to find a high-quality English voice (iOS Siri usually exposes en-US or en-GB)
                      const enVoice = voices.find(v => v.lang === 'en-US' || v.lang === 'en-GB' || v.lang.startsWith('en'))
                      if (enVoice) {
                        utterance.voice = enVoice
                      }
                      
                      window.speechSynthesis.speak(utterance)
                    }
                  }}
                  className="flex items-center gap-1.5 px-2 py-1 bg-violet-100 hover:bg-violet-200 text-violet-700 text-xs font-bold rounded-lg transition-colors active:scale-95"
                  title="ฟังเสียงพูด"
                >
                  🔊 ฟังเสียง
                </button>
              </div>
              <div className="p-4 space-y-2">
                {/* Image source */}
                {imagePreviewUrl && (
                  <div className="rounded-xl overflow-hidden border border-slate-100 mb-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imagePreviewUrl} alt="source" className="w-full max-h-32 object-contain bg-black" />
                    <div className="px-3 py-1.5 bg-slate-50 text-xs text-slate-400 flex items-center gap-1">
                      <span>📸</span> ข้อความที่อ่านได้จากรูป
                    </div>
                  </div>
                )}
                {/* Text source */}
                {inputText && (
                  <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                    <span className="text-lg">{imagePreviewUrl ? '📝' : '🇹🇭'}</span>
                    <p className="text-slate-700 text-sm leading-relaxed flex-1">{inputText}</p>
                  </div>
                )}
                <div className="flex items-start gap-3 p-3 bg-violet-50 rounded-xl">
                  <span className="text-lg">🇬🇧</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-violet-900 font-bold text-base leading-relaxed">
                      {result.original_en || result.translation}
                    </p>
                    {result.reading_th && (
                      <p className="text-violet-600/80 font-medium text-sm mt-0.5">
                        ({result.reading_th})
                      </p>
                    )}
                    {(result.original_en && result.original_en !== result.translation) && (
                      <p className="text-slate-600 text-sm mt-1.5 pt-1.5 border-t border-violet-100/50">
                        {result.translation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2 & 3: Grammar */}
            <section>
              <div className="px-1 mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">2–3 · โครงสร้าง & เหตุผล</span>
              </div>
              <GrammarPanel result={result} />
            </section>

            {/* Section 4: Vocabulary */}
            <section>
              <div className="px-1 mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  4 · คำศัพท์แต่ละคำ ({result.vocab.length} คำ)
                </span>
                {savedWords.length > 0 && (
                  <span className="text-xs text-green-600 font-semibold">✓ บันทึก {savedWords.length} คำ</span>
                )}
              </div>
              <div className="space-y-3">
                {result.vocab.map((v) => (
                  <VocabCard key={v.word} vocab={v} userId={DEMO_USER_ID}
                    onSaved={(word) => setSavedWords((prev) => [...prev, word])} />
                ))}
              </div>
            </section>

            {/* Section 5: Conjunctions */}
            {result.conjunctions && result.conjunctions.length > 0 && (
              <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-4 pt-3 pb-1 border-b border-slate-50">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">5 · คำเชื่อมในประโยค 🔗</span>
                </div>
                <div className="p-4 space-y-4">
                  {result.conjunctions.map((c, i) => (
                    <div key={i} className="space-y-2">
                      {/* Word + meaning */}
                      <div className="flex items-center gap-2">
                        <span className="font-black text-violet-700 text-base">&quot;{c.word}&quot;</span>
                        <span className="text-slate-500 text-sm">= {c.meaning_th}</span>
                      </div>
                      {/* Why used */}
                      <div className="bg-blue-50 rounded-xl px-3 py-2">
                        <p className="text-xs font-bold text-blue-700 mb-0.5">🤔 ทำไมถึงใช้ตัวนี้?</p>
                        <p className="text-sm text-blue-900">{c.why_used}</p>
                      </div>
                      {/* When to use */}
                      <div className="bg-green-50 rounded-xl px-3 py-2">
                        <p className="text-xs font-bold text-green-700 mb-0.5">✅ ใช้เมื่อไหร่?</p>
                        <p className="text-sm text-green-900">{c.when_to_use}</p>
                      </div>
                      {/* Alternatives */}
                      {c.alternatives && c.alternatives.length > 0 && (
                        <div className="bg-amber-50 rounded-xl px-3 py-2">
                          <p className="text-xs font-bold text-amber-700 mb-1.5">🔄 คำเชื่อมอื่นที่ใช้แทนได้</p>
                          <div className="space-y-1.5">
                            {c.alternatives.map((alt, j) => (
                              <div key={j} className="flex items-start gap-2">
                                <span className="font-bold text-amber-800 text-sm flex-shrink-0">&quot;{alt.word}&quot;</span>
                                <span className="text-amber-700 text-xs leading-relaxed">— {alt.difference}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 6: Use Cases */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-4 pt-3 pb-1 border-b border-slate-50">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">6 · สถานการณ์ใช้งาน</span>
              </div>
              <div className="p-4 space-y-2">
                {result.use_cases.map((uc, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-teal-100 text-teal-700 rounded-full text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                    <p className="text-slate-700 text-sm leading-relaxed">{uc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 7: Extension Sentences */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-4 pt-3 pb-1 border-b border-slate-50">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">7 · ประโยคต่อยอด</span>
              </div>
              <div className="p-4 space-y-3">
                {result.extension_sentences.map((s, i) => (
                  <div key={i} className="border border-slate-100 rounded-xl p-3 space-y-1">
                    <p className="text-slate-900 font-semibold text-sm">{s.en}</p>
                    <p className="text-slate-500 text-xs">{s.th}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Upgrade CTA */}
            <div className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-2xl p-5 text-white text-center">
              <p className="font-bold text-base mb-1">📚 บันทึกได้ไม่จำกัดกับ Pro</p>
              <p className="text-violet-200 text-xs mb-3">100 ครั้ง/วัน + สมุดศัพท์ + Quiz + OCR ไม่จำกัด</p>
              <a href="/upgrade" className="inline-block bg-white text-violet-700 font-bold text-sm px-6 py-2 rounded-xl hover:bg-violet-50 transition-colors">
                อัปเกรด Pro — 179 บาท/เดือน
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

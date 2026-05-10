'use client'

import { useState } from 'react'
import type { VocabItem } from '@/lib/supabase'

interface VocabCardProps {
  vocab: VocabItem
  userId?: string
  onSaved?: (word: string) => void
}

const FREQ_STARS = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

const TYPE_COLOR: Record<string, string> = {
  noun: 'bg-blue-100 text-blue-700',
  verb: 'bg-green-100 text-green-700',
  adjective: 'bg-amber-100 text-amber-700',
  adverb: 'bg-purple-100 text-purple-700',
  preposition: 'bg-rose-100 text-rose-700',
}

export default function VocabCard({ vocab, userId, onSaved }: VocabCardProps) {
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const typeColor = TYPE_COLOR[vocab.word_type?.toLowerCase() || ''] || 'bg-slate-100 text-slate-600'

  const handleSave = async () => {
    if (!userId) {
      alert('กรุณาเข้าสู่ระบบก่อนบันทึกคำศัพท์')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({
          userId,
          word_en: vocab.word,
          word_th: vocab.word_th,
          reading_th: vocab.reading_th,
          ipa: vocab.ipa,
          word_type: vocab.word_type,
          frequency: vocab.frequency,
          example: vocab.example,
          example_th: vocab.example_th,
          example_reading_th: vocab.example_reading_th,
          related_words: vocab.related_words,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setSaved(true)
        onSaved?.(vocab.word)
      } else {
        alert(`บันทึกไม่สำเร็จ: ${data.error || 'Unknown error'}`)
      }
    } catch (e) {
      alert(`บันทึกไม่สำเร็จ: ${e}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-bold text-slate-900">{vocab.word}</h3>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor}`}>
              {vocab.word_type}
            </span>
          </div>
          <p className="text-violet-600 font-semibold text-base mt-0.5">{vocab.word_th}</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saved || saving}
          className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 ${
            saved
              ? 'bg-green-100 text-green-700'
              : 'bg-violet-600 hover:bg-violet-700 text-white'
          }`}
        >
          {saving ? '...' : saved ? '✓ บันทึกแล้ว' : '+ บันทึก'}
        </button>
      </div>

      {/* Pronunciation */}
      <div className="px-4 py-2 bg-slate-50 border-y border-slate-100 flex items-center gap-3">
        <span className="text-slate-500 text-sm">🔊 {vocab.reading_th}</span>
        <span className="text-slate-400 text-xs font-mono">{vocab.ipa}</span>
        <span className="ml-auto text-amber-400 text-xs tracking-tight">
          {FREQ_STARS(vocab.frequency)}
        </span>
      </div>

      {/* Example */}
      <div className="px-4 py-2.5 border-b border-slate-50">
        <p className="text-slate-500 text-xs uppercase font-semibold mb-1">ตัวอย่าง</p>
        <p className="text-slate-700 text-sm italic">{vocab.example}</p>
        {vocab.example_reading_th && (
          <p className="text-violet-600/70 text-sm mt-0.5 font-medium">({vocab.example_reading_th})</p>
        )}
        {vocab.example_th && (
          <p className="text-slate-500 text-sm mt-1 border-t border-slate-100 pt-1">{vocab.example_th}</p>
        )}
      </div>

      {/* Related words */}
      {vocab.related_words?.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {vocab.related_words.map((w) => (
            <span key={w} className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">
              {w}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

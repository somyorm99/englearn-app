'use client'

import { useEffect, useState } from 'react'
import type { VocabRow } from '@/lib/supabase'

import { useAuth } from '@/contexts/AuthContext'

type QuizQuestion = {
  word: VocabRow
  choices: string[]
  correct: string
}

function generateQuiz(words: VocabRow[]): QuizQuestion[] {
  if (words.length < 4) return []
  return words.map((word) => {
    const others = words.filter((w) => w.word_en !== word.word_en)
    const wrong = others.sort(() => Math.random() - 0.5).slice(0, 3).map((w) => w.word_th)
    const choices = [word.word_th, ...wrong].sort(() => Math.random() - 0.5)
    return { word, choices, correct: word.word_th }
  })
}

export default function VocabPage() {
  const { user, loading: authLoading } = useAuth()
  const [words, setWords] = useState<VocabRow[]>([])
  const [loading, setLoading] = useState(true)
  const [quizMode, setQuizMode] = useState(false)
  const [quiz, setQuiz] = useState<QuizQuestion[]>([])
  const [quizIndex, setQuizIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [quizDone, setQuizDone] = useState(false)

  useEffect(() => {
    if (!authLoading) {
      if (user) {
        fetchWords(user.id)
      } else {
        setWords([])
        setLoading(false)
      }
    }
  }, [user, authLoading])

  const fetchWords = async (userId: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/vocab?userId=${userId}`)
      const data = await res.json()
      setWords(data.words || [])
    } catch {
      console.error('Failed to load vocab')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!user) return
    await fetch(`/api/vocab?id=${id}&userId=${user.id}`, { method: 'DELETE' })
    setWords((prev) => prev.filter((w) => w.id !== id))
  }

  const startQuiz = () => {
    const q = generateQuiz(words)
    setQuiz(q)
    setQuizIndex(0)
    setScore(0)
    setSelected(null)
    setQuizDone(false)
    setQuizMode(true)
  }

  const handleAnswer = (choice: string) => {
    if (selected) return
    setSelected(choice)
    if (choice === quiz[quizIndex].correct) setScore((s) => s + 1)
    setTimeout(() => {
      if (quizIndex + 1 >= quiz.length) {
        setQuizDone(true)
      } else {
        setQuizIndex((i) => i + 1)
        setSelected(null)
      }
    }, 1000)
  }

  const FREQ_STARS = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

  // ─── Quiz Mode ───
  if (quizMode) {
    if (quizDone) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-violet-50 to-white flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
            <div className="text-5xl mb-4">{score >= quiz.length * 0.8 ? '🏆' : '📚'}</div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">Quiz เสร็จแล้ว!</h2>
            <p className="text-slate-500 text-sm mb-6">
              คุณตอบถูก <span className="text-violet-600 font-bold">{score}</span> จาก {quiz.length} ข้อ
            </p>
            <div className="space-y-2">
              <button
                onClick={startQuiz}
                className="w-full bg-violet-600 text-white font-bold py-3 rounded-xl hover:bg-violet-700 transition-colors"
              >
                เล่นอีกครั้ง
              </button>
              <button
                onClick={() => setQuizMode(false)}
                className="w-full text-slate-500 font-medium py-2 text-sm hover:text-slate-700"
              >
                กลับสมุดศัพท์
              </button>
            </div>
          </div>
        </div>
      )
    }

    const q = quiz[quizIndex]
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 to-white">
        <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100">
          <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
            <button onClick={() => setQuizMode(false)} className="text-slate-400 hover:text-slate-600 text-sm">
              ← ออก
            </button>
            <span className="font-bold text-slate-700 text-sm">
              {quizIndex + 1} / {quiz.length}
            </span>
            <span className="text-sm font-bold text-violet-600">✓ {score}</span>
          </div>
          {/* Progress bar */}
          <div className="h-1 bg-slate-100">
            <div
              className="h-full bg-violet-500 transition-all duration-300"
              style={{ width: `${((quizIndex + 1) / quiz.length) * 100}%` }}
            />
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-10 pb-20">
          <div className="text-center mb-8">
            <p className="text-slate-400 text-sm mb-2">คำนี้แปลว่าอะไร?</p>
            <h2 className="text-4xl font-black text-slate-900 mb-1">{q.word.word_en}</h2>
            <p className="text-slate-400 text-sm font-mono">{q.word.ipa}</p>
          </div>

          <div className="space-y-3">
            {q.choices.map((choice) => {
              let style = 'bg-white border-slate-200 text-slate-800'
              if (selected) {
                if (choice === q.correct) style = 'bg-green-50 border-green-400 text-green-800'
                else if (choice === selected) style = 'bg-red-50 border-red-400 text-red-800'
                else style = 'bg-slate-50 border-slate-200 text-slate-400'
              }
              return (
                <button
                  key={choice}
                  onClick={() => handleAnswer(choice)}
                  className={`w-full border-2 rounded-xl p-4 text-base font-semibold text-left transition-all duration-200 ${style}`}
                >
                  {choice}
                </button>
              )
            })}
          </div>
        </main>
      </div>
    )
  }

  // ─── Vocab List ───
  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-violet-600 rounded-lg flex items-center justify-center text-white text-sm font-black">E</div>
            <span className="font-black text-slate-900 tracking-tight">Eng<span className="text-violet-600">Learn</span></span>
          </a>
          {words.length >= 4 && (
            <button
              onClick={startQuiz}
              className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white text-sm font-bold rounded-xl hover:bg-violet-700 transition-colors active:scale-95"
            >
              🎯 ทำ Quiz
            </button>
          )}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 pb-20">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black text-slate-900">📚 สมุดศัพท์ของฉัน</h1>
            <p className="text-slate-400 text-xs mt-0.5">{words.length} คำที่บันทึกไว้</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-100 rounded-2xl h-28" />
            ))}
          </div>
        ) : words.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📖</div>
            <h2 className="text-lg font-bold text-slate-600 mb-2">ยังไม่มีคำศัพท์</h2>
            <p className="text-slate-400 text-sm mb-4">กลับไปแปลประโยคและกด + บันทึก</p>
            <a href="/" className="inline-block bg-violet-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-violet-700 transition-colors">
              ไปแปลเลย →
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            {words.map((word) => (
              <div key={word.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-slate-900">{word.word_en}</h3>
                    <p className="text-violet-600 font-semibold">{word.word_th}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(word.id)}
                    className="text-slate-300 hover:text-red-400 transition-colors p-1"
                    title="ลบคำนี้"
                  >
                    🗑️
                  </button>
                </div>

                <div className="px-4 py-2 bg-slate-50 border-y border-slate-100 flex items-center gap-3">
                  <span className="text-slate-500 text-sm">{word.reading_th}</span>
                  <span className="text-slate-400 text-xs font-mono">{word.ipa}</span>
                  <span className="ml-auto text-amber-400 text-xs">{FREQ_STARS(word.frequency || 3)}</span>
                </div>

                <div className="px-4 py-2.5">
                  <span className="inline-block text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full mr-2">{word.word_type}</span>
                  <div className="mt-1">
                    <p className="text-slate-600 text-sm italic">{word.example}</p>
                    {word.example_th && (
                      <p className="text-slate-500 text-sm mt-0.5">{word.example_th}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {words.length > 0 && words.length < 4 && (
          <p className="text-center text-slate-400 text-xs mt-6">
            บันทึกอีก {4 - words.length} คำ เพื่อเริ่ม Quiz ได้
          </p>
        )}
      </main>
    </div>
  )
}

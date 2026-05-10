'use client'

import { useState, useRef } from 'react'

interface TranslateBoxProps {
  onTranslate: (text: string) => void
  onTranslateImage: (file: File) => void
  isLoading: boolean
}

export default function TranslateBox({ onTranslate, onTranslateImage, isLoading }: TranslateBoxProps) {
  const [text, setText] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [mode, setMode] = useState<'text' | 'image'>('text')
  const [isListening, setIsListening] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null)
  const maxChars = 500

  const handleImageSelect = (file: File) => {
    if (!file.type.startsWith('image/')) return
    setImageFile(file)
    const url = URL.createObjectURL(file)
    setImagePreview(url)
    setMode('image')
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleImageSelect(file)
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'))
    if (item) {
      const file = item.getAsFile()
      if (file) {
        e.preventDefault()
        handleImageSelect(file)
      }
    }
  }

  const clearImage = () => {
    setImagePreview(null)
    setImageFile(null)
    setMode('text')
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('เบราว์เซอร์ของคุณไม่รองรับระบบสั่งงานด้วยเสียง (แนะนำให้ใช้ Chrome, Edge หรือ Safari)')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'th-TH' // This handles both Thai and English usually
    recognition.continuous = false
    recognition.interimResults = true

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let currentTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        currentTranscript += event.results[i][0].transcript
      }
      // If it's final, append it, otherwise just show interim maybe?
      // Actually simpler: just replace the entire text if it's empty, or append if there's already text.
      // To prevent replacing the whole box while speaking, we should just overwrite the text while in interim if text was empty.
      // For simplicity, let's just append final results or overwrite.
      // Actually, standard practice for simple dictation:
      if (event.results[event.results.length - 1].isFinal) {
        setText(prev => (prev + ' ' + event.results[event.results.length - 1][0].transcript).trim())
      }
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.start()
    setIsListening(true)
    recognitionRef.current = recognition
  }

  const handleSubmit = () => {
    if (isLoading) return
    if (mode === 'image' && imageFile) {
      onTranslateImage(imageFile)
    } else if (text.trim()) {
      onTranslate(text.trim())
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) handleSubmit()
  }

  const canSubmit = mode === 'image' ? !!imageFile : !!text.trim()

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

      {/* Mode tabs */}
      <div className="flex border-b border-slate-100">
        <button
          onClick={() => { setMode('text'); clearImage() }}
          className={`flex-1 py-2.5 text-xs font-bold tracking-wide transition-colors ${
            mode === 'text'
              ? 'bg-violet-50 text-violet-700 border-b-2 border-violet-500'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          ⌨️ พิมพ์ข้อความ
        </button>
        <button
          onClick={() => setMode('image')}
          className={`flex-1 py-2.5 text-xs font-bold tracking-wide transition-colors ${
            mode === 'image'
              ? 'bg-violet-50 text-violet-700 border-b-2 border-violet-500'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          📸 แคปซับ / ถ่ายรูป
        </button>
      </div>

      {/* Text mode */}
      {mode === 'text' && (
        <div className="p-4" onPaste={handlePaste}>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              พิมพ์ข้อความที่ต้องการแปล
            </label>
            <button
              onClick={toggleListening}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                isListening
                  ? 'bg-red-100 text-red-600 animate-pulse'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {isListening ? '🔴 กำลังฟัง...' : '🎙️ พูดแทนพิมพ์'}
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, maxChars))}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="ฉันกำลังไปโรงเรียน หรือ I love learning English..."
            rows={4}
            className="w-full text-slate-800 text-base leading-relaxed resize-none outline-none placeholder-slate-300 font-medium"
          />
        </div>
      )}

      {/* Image mode */}
      {mode === 'image' && (
        <div className="p-4">
          {!imagePreview ? (
            <div className="space-y-3">
              {/* Upload buttons */}
              <div className="grid grid-cols-2 gap-3">
                {/* Camera — mobile opens camera directly */}
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-violet-200 rounded-xl hover:border-violet-400 hover:bg-violet-50 transition-all active:scale-95"
                >
                  <span className="text-3xl">📷</span>
                  <span className="text-xs font-semibold text-violet-600">ถ่ายรูป</span>
                  <span className="text-xs text-slate-400 text-center">เปิดกล้องถ่ายซับ</span>
                </button>

                {/* Upload file */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-slate-200 rounded-xl hover:border-slate-400 hover:bg-slate-50 transition-all active:scale-95"
                >
                  <span className="text-3xl">🖼️</span>
                  <span className="text-xs font-semibold text-slate-600">อัปโหลดรูป</span>
                  <span className="text-xs text-slate-400 text-center">แคปหน้าจอ / Gallery</span>
                </button>
              </div>

              {/* Paste hint */}
              <p className="text-center text-xs text-slate-400">
                หรือ <kbd className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">Ctrl+V</kbd> วางรูปจาก clipboard ได้เลย
              </p>

              {/* Example hint */}
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
                <p className="text-amber-700 text-xs font-medium">💡 วิธีใช้</p>
                <p className="text-amber-600 text-xs mt-1">
                  แคปซับหนัง/ซีรีส์ → อัปโหลด → Claude อ่านข้อความแล้วสอน Grammar ให้เลย
                </p>
              </div>
            </div>
          ) : (
            /* Image preview */
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full max-h-48 object-contain bg-black"
                />
                <button
                  onClick={clearImage}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/60 hover:bg-black/80 text-white rounded-full text-xs flex items-center justify-center transition-colors"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-400 text-center">
                ✓ รูปพร้อมแล้ว — กด &ldquo;แปล &amp; สอน&rdquo; ด้านล่าง
              </p>
            </div>
          )}
        </div>
      )}

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      {/* Camera input — capture="environment" เปิดกล้องหลังมือถือ */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Footer / submit */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-100">
        {mode === 'text' ? (
          <span className={`text-xs ${text.length >= maxChars ? 'text-red-400' : 'text-slate-400'}`}>
            {text.length}/{maxChars}
          </span>
        ) : (
          <span className="text-xs text-slate-400">
            {imageFile ? `📎 ${imageFile.name}` : 'ยังไม่ได้เลือกรูป'}
          </span>
        )}

        <div className="flex gap-2">
          {(mode === 'text' && text) && (
            <button
              onClick={() => setText('')}
              className="px-3 py-2 text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              ล้าง
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || isLoading}
            className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold rounded-xl transition-all duration-200 active:scale-95"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {mode === 'image' ? 'กำลังอ่านรูป...' : 'กำลังวิเคราะห์...'}
              </>
            ) : (
              <>{mode === 'image' ? '🔍 อ่านรูป & สอน' : '🔍 แปล & สอน'}</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

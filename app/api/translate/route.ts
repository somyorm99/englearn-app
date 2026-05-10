import { NextRequest, NextResponse } from 'next/server'
import { translateText, translateImage } from '@/lib/claude'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || ''

    // ── Image (OCR) mode ─────────────────────────────────
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('image') as File | null
      const userId = form.get('userId') as string | null

      if (!file) {
        return NextResponse.json({ error: 'No image provided' }, { status: 400 })
      }

      const maxSize = 5 * 1024 * 1024 // 5MB
      if (file.size > maxSize) {
        return NextResponse.json({ error: 'Image too large (max 5MB)' }, { status: 400 })
      }

      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json({ error: 'Unsupported image format' }, { status: 400 })
      }

      const arrayBuffer = await file.arrayBuffer()
      const base64 = Buffer.from(arrayBuffer).toString('base64')
      const mediaType = file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

      const { extractedText, result } = await translateImage(base64, mediaType)

      if (userId) {
        getSupabaseAdmin()
          .from('translations')
          .insert({ user_id: userId, input_text: `[IMAGE] ${extractedText}`, output_json: result })
          .then(({ error }) => {
            if (error) console.error('Failed to save translation:', error)
          })
      }

      return NextResponse.json({ success: true, data: result, extractedText })
    }

    // ── Text mode ────────────────────────────────────────
    const body = await request.json()
    const { text, userId } = body

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 })
    }
    if (text.length > 2000) {
      return NextResponse.json({ error: 'Text too long (max 2000 characters)' }, { status: 400 })
    }

    const result = await translateText(text.trim())

    if (userId) {
      getSupabaseAdmin()
        .from('translations')
        .insert({ user_id: userId, input_text: text.trim(), output_json: result })
        .then(({ error }) => {
          if (error) console.error('Failed to save translation:', error)
        })
    }

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('Translation error:', error)
    return NextResponse.json({ error: 'Translation failed. Please try again.' }, { status: 500 })
  }
}

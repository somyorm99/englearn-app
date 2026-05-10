import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

// GET /api/vocab?userId=xxx
export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ words: [] })

  const { data, error } = await getSupabaseAdmin()
    .from('vocab_book')
    .select('*')
    .eq('user_id', userId)
    .order('saved_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ words: data })
}

// POST /api/vocab — save a word
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, word_en, word_th, reading_th, ipa, word_type, frequency, example, example_th, example_reading_th, related_words } = body

    if (!userId || !word_en) {
      return NextResponse.json({ error: 'userId and word_en required' }, { status: 400 })
    }

    const { error } = await getSupabaseAdmin()
      .from('vocab_book')
      .upsert(
        { user_id: userId, word_en, word_th, reading_th, ipa, word_type, frequency, example, example_th, example_reading_th, related_words },
        { onConflict: 'user_id,word_en' }
      )

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to save word' }, { status: 500 })
  }
}

// DELETE /api/vocab?id=xxx&userId=xxx
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id')
  const userId = request.nextUrl.searchParams.get('userId')

  if (!id || !userId) return NextResponse.json({ error: 'id and userId required' }, { status: 400 })

  const { error } = await getSupabaseAdmin()
    .from('vocab_book')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

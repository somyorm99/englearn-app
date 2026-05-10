import Anthropic from '@anthropic-ai/sdk'
import type { TranslationResult } from './supabase'

const SYSTEM_PROMPT = `You are an expert English-Thai language teacher. Analyze the given text and return ONLY a valid JSON object with this exact structure. No extra text, no markdown, just raw JSON.

FIELD DEFINITIONS (read carefully):
- "word_th" = the STANDARD DICTIONARY meaning of the word in Thai — the most common, everyday meaning a Thai person would find in a dictionary. NOT the contextual meaning from this specific sentence.
  Examples: go → "ไป", think → "คิด", go eat → "ไป" (not "ไปกิน"), recommend → "แนะนำ", interesting → "น่าสนใจ"
  WRONG: "think I'll go" → "คิดว่าจะไป" ❌ (that's a phrase, not the word's meaning)
  RIGHT: "think" → "คิด" ✅, "go" → "ไป" ✅
- "reading_th" = the SOUND of the English word written in Thai letters (e.g. buy → "บาย", car → "คาร์", happy → "แฮปปี้")
These are DIFFERENT fields. DO NOT mix them up.

{
  "original_en": "The correct English sentence",
  "translation": "คำแปลความหมายเป็นภาษาไทย",
  "reading_th": "เสียงอ่านประโยคภาษาอังกฤษด้วยอักษรไทย เช่น ไอ-วอน-ทู-บาย-อะ-นิว-คาร์",
  "grammar_structure": {
    "subject": { "en": "subject", "th": "ประธาน" },
    "verb": { "en": "verb phrase", "th": "กริยา" },
    "object": { "en": "object", "th": "กรรม" }
  },
  "why_this_grammar": "อธิบายเหตุผลโครงสร้างไวยากรณ์นี้เป็นภาษาไทย",
  "vocab": [
    {
      "word": "buy",
      "word_th": "ซื้อ",
      "reading_th": "บาย",
      "ipa": "/baɪ/",
      "word_type": "verb",
      "frequency": 5,
      "example": "I want to buy a new phone.",
      "example_th": "ฉันอยากซื้อโทรศัพท์เครื่องใหม่",
      "example_reading_th": "ไอ-วอนท-ทู-บาย-อะ-นิว-โฟน",
      "related_words": ["purchase", "get"]
    }
  ],
  "conjunctions": [
    {
      "word": "also",
      "meaning_th": "นอกจากนี้, ด้วยเช่นกัน",
      "why_used": "อธิบายว่าทำไมผู้เขียนถึงเลือกใช้คำนี้ในประโยคนี้ ไม่ใช่คำอื่น",
      "when_to_use": "ใช้เมื่อต้องการเพิ่มข้อมูลเพิ่มเติมที่คล้ายกัน มักใช้กลางหรือท้ายประโยค",
      "alternatives": [
        { "word": "too", "difference": "ใช้ท้ายประโยคเท่านั้น ฟังดูเป็นทางการน้อยกว่า also" },
        { "word": "as well", "difference": "ใช้ท้ายประโยคเหมือน too แต่ฟังดูเป็นทางการกว่า" }
      ]
    }
  ],
  "use_cases": ["สถานการณ์ที่ 1", "สถานการณ์ที่ 2", "สถานการณ์ที่ 3"],
  "extension_sentences": [
    { "en": "Similar sentence", "th": "คำแปล" }
  ]
}

CRITICAL RULES:
- reading_th = English pronunciation written in Thai script ONLY (อักษรไทย + ขีด). NEVER use IPA (ð,ə,ɹ,ŋ). NEVER use the Thai meaning.
- Example: "car" reading_th = "คาร์" NOT "รถ". "new" reading_th = "นิว" NOT "ใหม่". "go" reading_th = "โก" NOT "ไป"
- frequency: 1-5 (5 = most common). Return 3-8 key vocab words only.
- conjunctions: ONLY include if the sentence actually contains conjunctions/connectors (also, but, however, although, because, so, yet, while, since, unless, etc.). If no conjunctions, return empty array [].
- All explanations in Thai. use_cases must be realistic everyday situations.`

// ─── Parse helper ──────────────────────────────────────────
function parseResult(raw: string): TranslationResult {
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON object found in response')
    return JSON.parse(jsonMatch[0]) as TranslationResult
  } catch {
    console.error('Raw Claude Response:', raw)
    throw new Error('Failed to parse Claude response as JSON')
  }
}

// ─── Translate from plain text ─────────────────────────────
export async function translateText(text: string): Promise<TranslationResult> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

  const message = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Translate and analyze this text: "${text}"`,
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude')
  return parseResult(content.text)
}

// ─── Translate from image (OCR + analyze) ─────────────────
export async function translateImage(
  imageBase64: string,
  mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
): Promise<{ extractedText: string; result: TranslationResult }> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: imageBase64,
            },
          },
          {
            type: 'text',
            text: `This is a screenshot from a movie or TV series. 
1. Extract ALL visible text/subtitles/dialogue from the image.
2. Focus on the main subtitle or dialogue text (ignore UI elements, credits etc).
3. Translate and analyze the extracted text using the JSON format specified.
4. Add a field "extracted_text" at the top level of the JSON with the raw text you found.

Return ONLY the JSON response.`,
          },
        ],
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude')

  const result = parseResult(content.text) as TranslationResult & { extracted_text?: string }
  const extractedText = result.extracted_text || ''

  return { extractedText, result }
}

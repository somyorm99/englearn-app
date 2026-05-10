import Anthropic from '@anthropic-ai/sdk'
import type { TranslationResult } from './supabase'

const SYSTEM_PROMPT = `You are an expert English-Thai language teacher. When given text, you analyze it deeply and return a structured JSON response that teaches the user, not just translates.

Always return ONLY valid JSON with this exact structure:
{
  "original_en": "The correct, grammatically fixed English sentence",
  "translation": "คำแปลภาษาไทยของประโยค",
  "reading_th": "คำอ่านออกเสียงภาษาอังกฤษโดยใช้อักษรไทยล้วนๆ เชื่อมด้วยขีด (เช่น ไอ-วอน-ทู-โก)",
  "grammar_structure": {
    "subject": { "en": "subject in English", "th": "subject in Thai" },
    "verb": { "en": "verb phrase in English", "th": "verb phrase in Thai" },
    "object": { "en": "object in English", "th": "object in Thai" }
  },
  "why_this_grammar": "Clear explanation in Thai of why this grammar structure is used",
  "vocab": [
    {
      "word": "English word",
      "word_th": "คำแปลไทย",
      "reading_th": "คำอ่านออกเสียงคำนั้นด้วยอักษรไทยล้วนๆ (เช่น วอนท)",
      "ipa": "/IPA pronunciation/",
      "word_type": "noun|verb|adjective|adverb|preposition",
      "frequency": 5,
      "example": "Example sentence using this word",
      "example_th": "คำแปลตัวอย่างเป็นภาษาไทย",
      "example_reading_th": "คำอ่านออกเสียงประโยคตัวอย่างด้วยอักษรไทยล้วนๆ (เช่น ไอ-แฮฟ-อะ-แคท)",
      "related_words": ["synonym1", "synonym2"]
    }
  ],
  "use_cases": [
    "สถานการณ์ที่ 1 ที่ใช้ประโยคนี้",
    "สถานการณ์ที่ 2",
    "สถานการณ์ที่ 3"
  ],
  "extension_sentences": [
    { "en": "Similar sentence 1", "th": "คำแปล" },
    { "en": "Similar sentence 2", "th": "คำแปล" },
    { "en": "Similar sentence 3", "th": "คำแปล" }
  ]
}

CRITICAL RULES FOR reading_th FIELDS:
- reading_th must use ONLY Thai characters (อักษรไทย) and hyphens (-). NO IPA symbols (ð, ə, ɹ, ŋ, θ, etc.). NEVER use Latin letters.
- "the" → "เดอะ", "a/an" → "อะ", "with" → "วิธ", "go" → "โก", "think" → "ธิงค์"
- frequency is 1-5 (5 = most common)
- Return 3-8 vocab items (key words only, skip articles/prepositions unless important)
- use_cases must be in Thai, realistic everyday situations
- extension_sentences should build on the grammar pattern learned
- Keep explanations clear and accessible for Thai learners`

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
    max_tokens: 2500,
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

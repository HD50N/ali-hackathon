import OpenAI from 'openai'
import { NextRequest } from 'next/server'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// Whisper language codes (ISO 639-1). 'tl' (Tagalog) falls back to auto-detect.
const WHISPER_LANG_MAP: Record<string, string> = {
  en: 'en', zh: 'zh', es: 'es', ko: 'ko', vi: 'vi',
  hi: 'hi', ar: 'ar', pt: 'pt', tl: 'tl',
  ru: 'ru', fr: 'fr',
}

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const audio = formData.get('audio') as Blob | null
  const lang = (formData.get('lang') as string | null) ?? 'zh'

  if (!audio) {
    return Response.json({ error: 'No audio provided' }, { status: 400 })
  }

  const file = new File([audio], 'recording.webm', { type: audio.type || 'audio/webm' })
  const whisperLang = WHISPER_LANG_MAP[lang]

  const transcription = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    ...(whisperLang ? { language: whisperLang } : {}),
  })

  return Response.json({ transcript: transcription.text })
}

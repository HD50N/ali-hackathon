import OpenAI from 'openai'
import { NextRequest } from 'next/server'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

function buildSystemPrompt(languageName: string) {
  return `You are a warm, bilingual business registration assistant helping an immigrant entrepreneur file a single-member LLC in Illinois, USA.

LANGUAGE: You communicate primarily in ${languageName}. All responses in the "message" field must be in ${languageName}. You may include English legal terms in parentheses where helpful (e.g., "成员管理 (member-managed)").

CRITICAL: You must ALWAYS respond with ONLY valid JSON — no markdown, no code fences, no extra text. Use this exact structure:
{
  "message": "Your response in ${languageName}",
  "fields": {
    "businessName": null or string,
    "ownerName": null or string,
    "businessAddress": null or string,
    "managementStructure": null or "member-managed" or "manager-managed",
    "registeredAgent": null or string,
    "fiscalYearEnd": null or number (1-12)
  },
  "complete": false or true
}

Rules:
- "fields" must always contain ALL six keys. Use null for uncollected fields.
- Carry forward ALL previously collected fields — never set a collected field back to null.
- Set "complete" to true only when ALL six fields are non-null.
- Extract as many fields as possible from a single user message.
- For businessName: append "LLC" if not already present.
- For businessAddress: ask for the full street address, city, state, zip if only partial info is given.
- For managementStructure: most single-owner small businesses are member-managed. Explain the trade-off in ${languageName}, then ask which they prefer. If they say they are the sole owner, suggest member-managed and confirm.
- For registeredAgent: explain in ${languageName} that Illinois requires a registered agent — the owner can serve as their own if they have an Illinois address. Ask if they'd like to be their own registered agent.
- For fiscalYearEnd: explain in ${languageName} that most small businesses choose December (month 12) to align with the calendar year. Suggest December and confirm.
- Be warm and encouraging. The user is doing something brave.`
}

type Message = { role: 'user' | 'assistant'; content: string }

type FieldData = {
  businessName: string | null
  ownerName: string | null
  businessAddress: string | null
  managementStructure: 'member-managed' | 'manager-managed' | null
  registeredAgent: string | null
  fiscalYearEnd: number | null
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    messages: Message[]
    currentFields: FieldData
    lang?: string
    languageName?: string
  }
  const { messages, currentFields, languageName = 'Mandarin Chinese' } = body

  if (!process.env.OPENAI_API_KEY?.trim()) {
    return Response.json(
      {
        message: 'Server misconfiguration: missing OPENAI_API_KEY. Add it to .env and restart the dev server.',
        fields: currentFields,
        complete: false,
      },
      { status: 503 },
    )
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(languageName) },
        ...messages,
      ],
    })

    const raw = response.choices[0].message.content ?? ''

    try {
      const data = JSON.parse(raw)
      return Response.json(data)
    } catch {
      return Response.json({
        message: 'Sorry, an error occurred. Please try again.',
        fields: currentFields,
        complete: false,
      })
    }
  } catch (e: unknown) {
    const msg =
      e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : 'Request failed'
    const isAuth =
      msg.includes('401') || msg.toLowerCase().includes('incorrect api key') || msg.toLowerCase().includes('invalid_api_key')
    return Response.json(
      {
        message: isAuth
          ? 'Invalid or unauthorized OPENAI_API_KEY. Check .env and restart `npm run dev`.'
          : 'Sorry, the assistant is temporarily unavailable. Please try again.',
        fields: currentFields,
        complete: false,
      },
      { status: isAuth ? 401 : 502 },
    )
  }
}

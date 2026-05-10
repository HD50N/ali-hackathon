'use client'

import { useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'

type FieldData = {
  businessName: string | null
  ownerName: string | null
  businessAddress: string | null
  managementStructure: 'member-managed' | 'manager-managed' | null
  registeredAgent: string | null
  fiscalYearEnd: number | null
}

type Message = { role: 'user' | 'assistant'; content: string }

const EMPTY_FIELDS: FieldData = {
  businessName: null,
  ownerName: null,
  businessAddress: null,
  managementStructure: null,
  registeredAgent: null,
  fiscalYearEnd: null,
}

const FIELD_CONFIG: { key: keyof FieldData; label: string }[] = [
  { key: 'businessName', label: 'Business Name' },
  { key: 'ownerName', label: 'Owner Name' },
  { key: 'businessAddress', label: 'Business Address' },
  { key: 'managementStructure', label: 'Management Structure' },
  { key: 'registeredAgent', label: 'Registered Agent' },
  { key: 'fiscalYearEnd', label: 'Fiscal Year End' },
]

const LANGUAGE_META: Record<string, { name: string; flag: string; greeting: string; placeholder: string }> = {
  en: {
    name: 'English', flag: '🇺🇸',
    greeting: "Hi! I'm your business registration assistant.\n\nTell me about the business you'd like to register — name, address, whether you're the sole owner. One sentence is all it takes!",
    placeholder: 'Type your message or click the mic to speak...',
  },
  zh: {
    name: 'Mandarin Chinese', flag: '🇨🇳',
    greeting: '您好！我是您的企业注册助手。\n\n请告诉我您想注册的企业信息，比如企业名称、地址，以及您是否是唯一的所有者。一句话就够了！',
    placeholder: '输入您的信息，或点击麦克风语音输入...',
  },
  es: {
    name: 'Spanish', flag: '🇪🇸',
    greeting: '¡Hola! Soy tu asistente de registro de empresas.\n\nCuéntame sobre el negocio que quieres registrar — nombre, dirección, si eres el único dueño. ¡Una sola oración está bien!',
    placeholder: 'Escribe tu mensaje o usa el micrófono...',
  },
  ko: {
    name: 'Korean', flag: '🇰🇷',
    greeting: '안녕하세요! 저는 귀하의 사업 등록 도우미입니다.\n\n등록하려는 사업에 대해 알려주세요 — 상호명, 주소, 단독 소유 여부. 한 문장으로 충분합니다!',
    placeholder: '메시지를 입력하거나 마이크를 사용하세요...',
  },
  vi: {
    name: 'Vietnamese', flag: '🇻🇳',
    greeting: 'Xin chào! Tôi là trợ lý đăng ký doanh nghiệp của bạn.\n\nHãy cho tôi biết về doanh nghiệp bạn muốn đăng ký — tên, địa chỉ, bạn có phải chủ sở hữu duy nhất không? Một câu là đủ!',
    placeholder: 'Nhập tin nhắn hoặc dùng microphone...',
  },
  hi: {
    name: 'Hindi', flag: '🇮🇳',
    greeting: 'नमस्ते! मैं आपका व्यवसाय पंजीकरण सहायक हूं।\n\nकृपया मुझे उस व्यवसाय के बारे में बताएं जिसे आप पंजीकृत करना चाहते हैं — नाम, पता, और क्या आप एकमात्र मालिक हैं? एक वाक्य काफी है!',
    placeholder: 'संदेश टाइप करें या माइक्रोफोन का उपयोग करें...',
  },
  ar: {
    name: 'Arabic', flag: '🇸🇦',
    greeting: 'مرحباً! أنا مساعدك لتسجيل الأعمال التجارية.\n\nأخبرني عن الشركة التي تريد تسجيلها — الاسم، العنوان، هل أنت المالك الوحيد؟ جملة واحدة تكفي!',
    placeholder: 'اكتب رسالتك أو استخدم الميكروفون...',
  },
  pt: {
    name: 'Portuguese', flag: '🇧🇷',
    greeting: 'Olá! Sou seu assistente de registro de empresa.\n\nMe conte sobre o negócio que você quer registrar — nome, endereço, se você é o único dono. Uma frase já basta!',
    placeholder: 'Digite sua mensagem ou use o microfone...',
  },
  tl: {
    name: 'Tagalog', flag: '🇵🇭',
    greeting: 'Kumusta! Ako ang iyong assistant sa pagpaparehistro ng negosyo.\n\nSabihin mo sa akin ang tungkol sa negosyong gusto mong irehistro — pangalan, address, at kung ikaw lang ang may-ari. Isang pangungusap na lang!',
    placeholder: 'I-type ang iyong mensahe o gamitin ang mikropono...',
  },
  ru: {
    name: 'Russian', flag: '🇷🇺',
    greeting: 'Здравствуйте! Я ваш помощник по регистрации бизнеса.\n\nРасскажите мне о бизнесе, который вы хотите зарегистрировать — название, адрес, являетесь ли вы единственным владельцем. Достаточно одного предложения!',
    placeholder: 'Введите сообщение или используйте микрофон...',
  },
  fr: {
    name: 'French', flag: '🇫🇷',
    greeting: "Bonjour ! Je suis votre assistant d'enregistrement d'entreprise.\n\nDites-moi tout sur l'entreprise que vous souhaitez enregistrer — nom, adresse, si vous êtes le seul propriétaire. Une seule phrase suffit !",
    placeholder: 'Tapez votre message ou utilisez le microphone...',
  },
}

const DEFAULT_LANG = 'zh'

function formatFieldValue(key: keyof FieldData, value: string | number | null): string {
  if (value === null) return ''
  if (key === 'managementStructure') return value === 'member-managed' ? 'Member-managed' : 'Manager-managed'
  if (key === 'fiscalYearEnd') {
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    return `${months[(value as number) - 1]} (Month ${value})`
  }
  return String(value)
}

export default function PlanClient() {
  const searchParams = useSearchParams()
  const langCode = searchParams.get('lang') ?? DEFAULT_LANG
  const lang = LANGUAGE_META[langCode] ?? LANGUAGE_META[DEFAULT_LANG]

  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: lang.greeting },
  ])
  const [fields, setFields] = useState<FieldData>(EMPTY_FIELDS)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [complete, setComplete] = useState(false)
  const [phase, setPhase] = useState<'chat' | 'filing'>('chat')

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    const newMessages: Message[] = [...messages, { role: 'user', content: trimmed }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, currentFields: fields, lang: langCode, languageName: lang.name }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.message }])
      setFields(data.fields)
      if (data.complete) setComplete(true)
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Network error. Please try again.' }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  async function toggleRecording() {
    if (recording) { mediaRecorderRef.current?.stop(); setRecording(false); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const fd = new FormData()
        fd.append('audio', blob, 'recording.webm')
        fd.append('lang', langCode)
        setLoading(true)
        try {
          const res = await fetch('/api/transcribe', { method: 'POST', body: fd })
          const { transcript } = await res.json()
          if (transcript?.trim()) await sendMessage(transcript)
          else setLoading(false)
        } catch { setLoading(false) }
      }
      recorder.start()
      mediaRecorderRef.current = recorder
      setRecording(true)
    } catch { alert('Microphone access denied. Please check your browser permissions.') }
  }

  const filledCount = Object.values(fields).filter(v => v !== null).length
  const totalFields = FIELD_CONFIG.length

  if (phase === 'filing') return <FilingStarted fields={fields} lang={lang} />

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-body)' }}
    >
      {/* Ambient glow */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center top, rgba(201,164,71,0.05) 0%, transparent 70%)' }}
      />

      {/* Header */}
      <header
        className="relative z-10 flex items-center justify-between px-6 py-4 shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <Link
          href="/"
          className="flex items-center gap-2 transition-opacity hover:opacity-70"
          style={{ color: 'var(--text-dim)', fontSize: '0.8125rem' }}
        >
          <span>←</span>
          <span className="font-display italic" style={{ color: 'var(--cream)', fontSize: '1rem' }}>FormBridge</span>
        </Link>

        <div className="flex items-center gap-4">
          <span className="text-xl">{lang.flag}</span>
          <div className="flex items-center gap-2.5">
            <div
              className="h-1 w-28 rounded-full overflow-hidden"
              style={{ background: 'var(--border-bright)' }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'var(--gold)' }}
                animate={{ width: `${(filledCount / totalFields) * 100}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 28 }}
              />
            </div>
            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>{filledCount}/{totalFields}</span>
          </div>
        </div>

        <span
          className="hidden sm:block text-xs tracking-widest uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Illinois LLC
        </span>
      </header>

      <div className="flex-1 flex overflow-hidden relative z-10">
        {/* ── Chat panel ── */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3 mt-0.5 shrink-0"
                      style={{ border: '1px solid var(--gold-border)', background: 'var(--gold-glow)' }}
                    >
                      {lang.flag}
                    </div>
                  )}
                  <div
                    className="max-w-[82%] sm:max-w-[68%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap"
                    style={
                      msg.role === 'assistant'
                        ? {
                            background: 'var(--gold-glow)',
                            border: '1px solid var(--gold-border)',
                            borderRadius: '0 16px 16px 16px',
                            color: 'var(--cream)',
                            borderLeft: '2px solid var(--gold)',
                          }
                        : {
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-bright)',
                            borderRadius: '16px 0 16px 16px',
                            color: 'var(--text)',
                          }
                    }
                  >
                    {msg.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3 mt-0.5 shrink-0"
                  style={{ border: '1px solid var(--gold-border)', background: 'var(--gold-glow)' }}
                >
                  {lang.flag}
                </div>
                <div
                  className="px-4 py-3.5"
                  style={{
                    background: 'var(--gold-glow)',
                    border: '1px solid var(--gold-border)',
                    borderRadius: '0 16px 16px 16px',
                    borderLeft: '2px solid var(--gold)',
                  }}
                >
                  <div className="flex gap-1.5 items-center">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: 'var(--gold)' }}
                        animate={{ opacity: [0.25, 1, 0.25] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18 }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div
            className="px-5 pb-5 pt-3 shrink-0"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <div
              className="flex items-center gap-2 px-3 py-2.5 rounded-2xl transition-all duration-150"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)' }}
              onFocus={() => {}}
            >
              <button
                onClick={toggleRecording}
                disabled={loading}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-150"
                style={
                  recording
                    ? { background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.3)', color: '#f87171' }
                    : { color: 'var(--text-dim)' }
                }
                title="Voice input"
              >
                {recording ? (
                  <motion.span
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="text-base"
                  >
                    ■
                  </motion.span>
                ) : (
                  <span className="text-base">🎤</span>
                )}
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) } }}
                disabled={loading || recording}
                placeholder={recording ? 'Listening...' : lang.placeholder}
                className="flex-1 bg-transparent outline-none text-sm min-w-0"
                style={{ color: 'var(--cream)', fontFamily: 'var(--font-body)' }}
              />

              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading || recording}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm transition-all duration-150 disabled:opacity-25"
                style={{ background: 'var(--gold)', color: 'var(--bg)' }}
              >
                →
              </button>
            </div>
          </div>
        </div>

        {/* ── Filing Document Sidebar ── */}
        <div
          className="w-80 flex-col shrink-0 hidden sm:flex"
          style={{ borderLeft: '1px solid var(--border)' }}
        >
          {/* Document header */}
          <div className="px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <div
              className="text-xs tracking-[0.2em] uppercase mb-1"
              style={{ color: 'var(--gold)', fontFamily: 'var(--font-body)' }}
            >
              Filing Document
            </div>
            <div className="font-display text-xl" style={{ color: 'var(--cream)' }}>
              Illinois LLC
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
              Draft · {filledCount} of {totalFields} complete
            </div>
          </div>

          {/* Document fields — legal document style with dotted leaders */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="space-y-0">
              {FIELD_CONFIG.map(({ key, label }) => {
                const value = fields[key]
                const filled = value !== null
                return (
                  <div
                    key={key}
                    className="relative py-3.5 transition-all duration-500"
                    style={{
                      borderBottom: '1px solid var(--border)',
                      paddingLeft: filled ? '10px' : '0',
                    }}
                  >
                    {/* Gold left bar when filled */}
                    <AnimatePresence>
                      {filled && (
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          className="absolute left-0 top-0 bottom-0 w-0.5 origin-top"
                          style={{ background: 'var(--gold)' }}
                        />
                      )}
                    </AnimatePresence>

                    <div className="flex items-baseline gap-1 min-w-0">
                      <span
                        className="text-[10px] tracking-[0.12em] uppercase shrink-0 transition-colors duration-300"
                        style={{
                          color: filled ? 'var(--gold)' : 'var(--text-muted)',
                          fontFamily: 'var(--font-body)',
                        }}
                      >
                        {label}
                      </span>
                      {/* Dotted leader */}
                      <div
                        className="flex-1 min-w-2 overflow-hidden"
                        style={{
                          borderBottom: '1px dotted var(--border-bright)',
                          marginBottom: '2px',
                        }}
                      />
                      <AnimatePresence mode="wait">
                        {filled ? (
                          <motion.span
                            key="value"
                            initial={{ opacity: 0, x: 4 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="text-[11px] font-medium text-right shrink-0 max-w-[140px] leading-snug"
                            style={{ color: 'var(--gold)', fontFamily: 'var(--font-body)' }}
                          >
                            {formatFieldValue(key, value)}
                          </motion.span>
                        ) : (
                          <motion.span
                            key="empty"
                            className="text-xs shrink-0"
                            style={{ color: 'var(--text-muted)', letterSpacing: '0.05em' }}
                          >
                            ·····
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* CTA */}
          <div className="px-6 py-5" style={{ borderTop: '1px solid var(--border)' }}>
            <AnimatePresence mode="wait">
              {complete ? (
                <motion.button
                  key="cta"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setPhase('filing')}
                  className="relative w-full py-3.5 rounded-xl font-display text-lg italic overflow-hidden group"
                  style={{ background: 'var(--gold)', color: 'var(--bg)' }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  {/* Shimmer */}
                  <span
                    className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"
                    style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)' }}
                  />
                  <span className="relative">Start Filing →</span>
                </motion.button>
              ) : (
                <motion.div
                  key="progress"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center"
                >
                  <div
                    className="text-xs mb-2"
                    style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}
                  >
                    {totalFields - filledCount} field{totalFields - filledCount !== 1 ? 's' : ''} remaining
                  </div>
                  <div
                    className="h-0.5 rounded-full overflow-hidden"
                    style={{ background: 'var(--border-bright)' }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'var(--gold)', opacity: 0.5 }}
                      animate={{ width: `${(filledCount / totalFields) * 100}%` }}
                      transition={{ type: 'spring', stiffness: 150, damping: 25 }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Mobile: Start Filing banner */}
      <AnimatePresence>
        {complete && phase === 'chat' && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="sm:hidden fixed bottom-0 left-0 right-0 p-4"
            style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--gold-border)' }}
          >
            <button
              onClick={() => setPhase('filing')}
              className="w-full py-3.5 rounded-xl font-display text-lg italic"
              style={{ background: 'var(--gold)', color: 'var(--bg)' }}
            >
              Start Filing →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000'

/** React 18 Strict Mode (Next.js dev) mounts twice and runs effects twice → duplicate `/start-filing` → two Playwright windows. */
let lastFilingBootstrapAt = 0

type AgentStatus = 'connecting' | 'running' | 'complete' | 'error' | 'offline'

function FilingStarted({ fields, lang }: { fields: FieldData; lang: { name: string; flag: string } }) {
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('connecting')
  const [step, setStep] = useState('Connecting to filing agent...')
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const sessionRef = useRef<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const now = Date.now()
    if (now - lastFilingBootstrapAt < 500) return
    lastFilingBootstrapAt = now

    async function startFiling() {
      try {
        const res = await fetch(`${BACKEND}/start-filing`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields, language: lang.name, targetEnv: process.env.NEXT_PUBLIC_TARGET_ENV ?? 'mock' }),
        })
        const data = await res.json()
        sessionRef.current = data.session_id
        setAgentStatus('running')
        setStep('Browser agent launched — opening filing application...')
      } catch {
        setAgentStatus('offline')
        setStep('Cannot reach the Python backend. Is it running on port 8000?')
      }
    }
    startFiling()
  }, [])

  useEffect(() => {
    if (agentStatus === 'offline' || agentStatus === 'complete' || agentStatus === 'error') return
    if (!sessionRef.current) return

    pollRef.current = setInterval(async () => {
      if (!sessionRef.current) return
      try {
        const res = await fetch(`${BACKEND}/status/${sessionRef.current}`)
        const data = await res.json()
        setStep((prev) => data.step ?? prev)
        setProgress(data.progress ?? 0)
        setLog(data.log ?? [])
        if (data.status === 'complete') {
          setAgentStatus('complete')
          if (pollRef.current) clearInterval(pollRef.current)
        } else if (data.status === 'error') {
          setAgentStatus('error')
          if (pollRef.current) clearInterval(pollRef.current)
        }
      } catch {
        // backend briefly unreachable — keep polling
      }
    }, 2000)

    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [agentStatus])

  const isRunning = agentStatus === 'connecting' || agentStatus === 'running'

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: 'var(--bg)', fontFamily: 'var(--font-body)' }}
    >
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(201,164,71,0.06) 0%, transparent 70%)' }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg"
      >
        {/* Seal */}
        <div className="relative mb-8 flex justify-center">
          {isRunning && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              className="absolute rounded-full"
              style={{ border: '1px dashed var(--gold-border)', width: 96, height: 96 }}
            />
          )}
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-4xl"
            style={{ border: '1px solid var(--gold-border)', background: 'var(--gold-glow)' }}
          >
            {agentStatus === 'complete' ? '✓' : agentStatus === 'error' || agentStatus === 'offline' ? '✕' : lang.flag}
          </div>
        </div>

        <h2 className="font-display text-4xl italic mb-2" style={{ color: 'var(--cream)' }}>
          {agentStatus === 'complete' ? 'Filing complete' : agentStatus === 'error' ? 'Agent error' : agentStatus === 'offline' ? 'Backend offline' : 'Agent filing...'}
        </h2>

        {/* Current step */}
        <p className="text-sm mb-6" style={{ color: agentStatus === 'error' || agentStatus === 'offline' ? '#f87171' : 'var(--text-dim)' }}>
          {step}
        </p>

        {/* Progress bar */}
        {isRunning && (
          <div className="mb-8 h-0.5 rounded-full overflow-hidden mx-auto w-48" style={{ background: 'var(--border-bright)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'var(--gold)' }}
              animate={{ width: progress > 0 ? `${progress * 100}%` : '15%' }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        )}

        {/* Activity log */}
        {log.length > 0 && (
          <div
            className="rounded-2xl text-left mb-8 overflow-hidden"
            style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
          >
            <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)', background: 'var(--gold-glow)' }}>
              <span className="text-xs tracking-[0.18em] uppercase" style={{ color: 'var(--gold)' }}>
                Agent Log
              </span>
            </div>
            <div className="px-5 py-3 space-y-1.5 max-h-40 overflow-y-auto">
              {log.map((entry, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2"
                >
                  <span style={{ color: 'var(--gold)', fontSize: '10px', marginTop: '2px' }}>▸</span>
                  <span className="text-xs" style={{ color: i === log.length - 1 ? 'var(--cream)' : 'var(--text-dim)' }}>
                    {entry}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Field summary */}
        <div
          className="rounded-2xl text-left overflow-hidden"
          style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
        >
          <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)', background: 'var(--gold-glow)' }}>
            <span className="text-xs tracking-[0.18em] uppercase" style={{ color: 'var(--gold)' }}>
              Filing Details · Illinois LLC
            </span>
          </div>
          <div className="px-5 py-2">
            {FIELD_CONFIG.map(({ key, label }) => (
              <div key={key} className="flex items-baseline gap-2 py-2.5" style={{ borderBottom: '1px solid var(--border)' }}>
                <span className="text-[10px] tracking-widest uppercase shrink-0" style={{ color: 'var(--text-muted)' }}>{label}</span>
                <div className="flex-1" style={{ borderBottom: '1px dotted var(--border-bright)', marginBottom: 2 }} />
                <span className="text-xs font-medium text-right shrink-0 max-w-[160px]" style={{ color: 'var(--gold)' }}>
                  {formatFieldValue(key, fields[key])}
                </span>
              </div>
            ))}
          </div>
        </div>

        {agentStatus === 'offline' && (
          <p className="text-xs mt-6" style={{ color: 'var(--text-muted)' }}>
            Run <code style={{ color: 'var(--gold)' }}>python backend/main.py</code> then refresh this page.
          </p>
        )}
      </motion.div>
    </div>
  )
}

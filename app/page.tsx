import Link from "next/link";

const LANGUAGES = [
  { code: 'en', native: 'English', english: 'English', flag: '🇺🇸' },
  { code: 'zh', native: '中文', english: 'Chinese', flag: '🇨🇳' },
  { code: 'es', native: 'Español', english: 'Spanish', flag: '🇪🇸' },
  { code: 'ko', native: '한국어', english: 'Korean', flag: '🇰🇷' },
  { code: 'vi', native: 'Tiếng Việt', english: 'Vietnamese', flag: '🇻🇳' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', flag: '🇮🇳' },
  { code: 'ar', native: 'العربية', english: 'Arabic', flag: '🇸🇦' },
  { code: 'pt', native: 'Português', english: 'Portuguese', flag: '🇧🇷' },
  { code: 'tl', native: 'Filipino', english: 'Tagalog', flag: '🇵🇭' },
  { code: 'ru', native: 'Русский', english: 'Russian', flag: '🇷🇺' },
  { code: 'fr', native: 'Français', english: 'French', flag: '🇫🇷' },
]

export default function Home() {
  return (
    <div className="min-h-screen relative overflow-x-hidden" style={{ background: 'var(--bg)' }}>

      {/* Warm glow at top */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center top, rgba(201,164,71,0.07) 0%, transparent 65%)',
        }}
      />

      {/* Nav */}
      <nav
        className="relative z-10 flex items-center justify-between px-8 py-5"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <span className="font-display text-xl italic" style={{ color: 'var(--cream)' }}>
          FormBridge
        </span>
        <div
          className="text-xs tracking-widest uppercase px-3 py-1 rounded-full"
          style={{
            color: 'var(--gold)',
            border: '1px solid var(--gold-border)',
            background: 'var(--gold-glow)',
            fontFamily: 'var(--font-body)',
          }}
        >
          Illinois LLC · Beta
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-8 pt-20 pb-10">
        <div className="flex items-start gap-2 mb-10">
          <div className="mt-2.5 h-px w-10 shrink-0" style={{ background: 'var(--gold)' }} />
          <span
            className="text-xs tracking-[0.25em] uppercase"
            style={{ color: 'var(--gold)', fontFamily: 'var(--font-body)' }}
          >
            Multilingual LLC Filing
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-12">
          <div>
            <h1
              className="font-display text-[clamp(3.5rem,8vw,6.5rem)] leading-[1.0] mb-8"
              style={{ color: 'var(--cream)' }}
            >
              Your language.
              <br />
              Their forms.
              <br />
              <em style={{ color: 'var(--gold)' }}>Our agent.</em>
            </h1>
            <p
              className="text-lg max-w-md leading-relaxed"
              style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-body)' }}
            >
              Describe your business in your native language. Our AI agent navigates
              the English government filing system for you — explaining every decision
              that matters along the way. No lawyer. No English required.
            </p>
          </div>

          {/* Decorative badge */}
          <div
            className="shrink-0 w-36 h-36 rounded-full flex flex-col items-center justify-center text-center hidden lg:flex"
            style={{
              border: '1px solid var(--gold-border)',
              background: 'var(--gold-glow)',
            }}
          >
            <div className="font-display text-3xl italic mb-1" style={{ color: 'var(--gold)' }}>11</div>
            <div className="text-xs tracking-widest uppercase" style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-body)' }}>
              Languages
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
              Free · 3 min
            </div>
          </div>
        </div>
      </section>

      {/* Language selector */}
      <section className="relative z-10 max-w-6xl mx-auto px-8 pb-16">
        <div className="flex items-center gap-5 mb-8">
          <div className="h-px flex-1" style={{ background: 'var(--border-bright)' }} />
          <span
            className="text-xs tracking-[0.18em] uppercase shrink-0"
            style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-body)' }}
          >
            Select your language to begin
          </span>
          <div className="h-px flex-1" style={{ background: 'var(--border-bright)' }} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          {LANGUAGES.map((lang) => (
            <Link
              key={lang.code}
              href={`/plan?lang=${lang.code}`}
              className="group relative flex flex-col items-center gap-2 p-5 rounded-2xl transition-all duration-200 cursor-pointer overflow-hidden"
              style={{
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
              }}
            >
              {/* Hover bg */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-2xl"
                style={{ background: 'var(--gold-dim)' }}
              />
              {/* Hover top border accent */}
              <div
                className="absolute top-0 left-4 right-4 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                style={{ background: 'var(--gold)' }}
              />

              <span className="relative text-3xl">{lang.flag}</span>
              <div className="relative text-center">
                <div
                  className="font-display text-base leading-snug group-hover:text-[var(--cream)] transition-colors"
                  style={{ color: 'var(--text)' }}
                >
                  {lang.native}
                </div>
                <div
                  className="text-xs mt-0.5"
                  style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}
                >
                  {lang.english}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        className="relative z-10"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <div className="max-w-6xl mx-auto px-8 py-16 grid grid-cols-1 sm:grid-cols-3 gap-12">
          {[
            {
              num: '01',
              title: 'Speak your language',
              body: 'Describe your business in one sentence. Name, address, ownership — the agent extracts everything.',
            },
            {
              num: '02',
              title: 'Agent fills the form',
              body: 'Our AI navigates the online LLC filing flow autonomously, filling every English field correctly.',
            },
            {
              num: '03',
              title: 'Review and confirm',
              body: 'Every decision explained in your language. Click to confirm, and your LLC is filed.',
            },
          ].map(({ num, title, body }) => (
            <div key={num} className="flex gap-5">
              <div
                className="font-display text-4xl italic shrink-0 leading-none mt-1"
                style={{ color: 'var(--gold)', opacity: 0.5 }}
              >
                {num}
              </div>
              <div>
                <div
                  className="font-display text-xl mb-2"
                  style={{ color: 'var(--cream)' }}
                >
                  {title}
                </div>
                <div
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-body)' }}
                >
                  {body}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="relative z-10 px-8 py-5 flex items-center justify-between"
        style={{
          borderTop: '1px solid var(--border)',
          fontFamily: 'var(--font-body)',
        }}
      >
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          FormBridge
        </span>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Illinois Secretary of State · Powered by GPT-4o
        </span>
      </footer>
    </div>
  );
}

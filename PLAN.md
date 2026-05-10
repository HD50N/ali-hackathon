# Cross-Language Operator Agent — Build Plan

## What It Is

A voice-driven AI agent that helps immigrant business owners file US government forms without needing to speak English or hire a lawyer. The user speaks in their native language (Chinese for the demo). The agent autonomously fills English forms, pauses on judgment calls to ask clarifying questions in Chinese, and completes the filing end-to-end.

The core insight: the barrier isn't translation — it's **judgment-mediated decisions** inside English-only systems. This agent acts instead of guides.

---

## User Flow — Two Phases

### Phase 1 — Planning (Next.js app)
The user never touches the government form. They talk to the agent in Chinese first.

1. User opens the Next.js app — conversational interface in Chinese
2. User describes their business by voice or text: *"我想注册一家有限责任公司，叫树香，在芝加哥，我是唯一的所有者"*
3. Claude extracts structured JSON from the description in a single call
4. Agent asks follow-up questions for anything missing (management structure, registered agent, fiscal year end) — each question includes Chinese context explaining the trade-off
5. Agent displays a confirmation summary: "Here's what I'll file: 树香 LLC, Chicago IL, Member-managed, December fiscal year..."
6. User reviews and clicks **"开始申请" (Start Filing)**

### Phase 2 — Agent Takes Over (new browser window)
Clicking the button hands off to the Python backend with the confirmed structured data.

7. Python launches browser-use, opens Illinois SOS portal in a new Playwright-controlled browser window
8. Agent fills fields autonomously using the confirmed data — no more questions needed
9. Overlay injects into the .gov site: field highlights, Chinese sidebar narrating progress
10. Filing completes — agent translates confirmation page and surfaces next steps in Chinese

### Why Two Phases
- Eliminates async tool-hook risk: browser-use starts with complete data, no mid-flow pauses required
- The handoff button is itself a wow moment — user confirmed everything, now watches the agent execute
- Cleaner UX: no surprises mid-form
- Unexpected clarifications mid-flow (if any) come back to the Next.js UI via WebSocket

---

## Demo Flow (3 minutes, Illinois LLC)

1. Chinese-speaking restaurant owner opens the app, speaks in Mandarin: *"I want to register my restaurant as an LLC, it's called Shu Xiang, located in Chicago, I'm the only owner."*
2. Agent extracts 6 structured field values from that single sentence, asks 2-3 follow-up questions in Chinese
3. Confirmation summary shown — user clicks "开始申请"
4. New browser window opens on Illinois SOS portal, agent starts filling fields autonomously
5. Chinese sidebar overlay narrates progress in real time
6. Filing completes — agent translates confirmation page, explains next steps in Chinese

### Three Wow Moments
- **One sentence → six form fields**: intent extraction is real, not just translation
- **Handoff button**: user confirmed everything in their language, now the English system handles itself
- **Cross-language close-the-loop**: confirmation page translated with next steps surfaced

---

## Form Types Supported

| Type | How It Works |
|------|-------------|
| Web forms (multi-step) | browser-use + Playwright, DOM-based field targeting |
| Fillable PDFs (in browser) | Same Playwright approach; Chrome PDF viewer exposes AcroForm fields as DOM elements |
| Flat PDFs (in browser) | Screenshot + Claude vision for coordinate-based field targeting |
| Downloadable fillable PDFs | `pypdf` / `pdfrw` for programmatic field writing |

For the demo: Illinois LLC = web form. All cases share the same voice → intent extraction → field mapping pipeline; only the actuator layer differs.

---

## Architecture

Three concurrent loops orchestrated from a Python backend:

```
Voice Loop:       Whisper (streaming STT) → Claude API (intent extraction → structured JSON)
Operation Loop:   browser-use → Claude Sonnet 4.6 → Playwright (autonomous form navigation)
Annotation Loop:  React overlay (injected via page.add_init_script) ← state pushed from Python
```

### Communication Bridge
- **Python → Browser**: `page.evaluate('window.updateOverlayState(...)')` pushes state into the overlay
- **Browser → Python**: `page.expose_function('onUserVoice', handler)` for voice responses flowing back

---

## Future: Embedded Live Stream (Post-Hackathon)

Instead of opening a new browser window, embed a live video stream of the agent's Playwright session directly in the Next.js UI — user sees the form being filled in real time without leaving the app.

**How it would work:**
- Python uses Playwright's `page.screenshot()` in a tight loop (or CDP streaming) to capture frames
- Frames are streamed to the Next.js frontend via WebSocket or WebRTC
- Next.js renders the stream in a `<video>` or `<canvas>` element alongside the planning panel
- The overlay (highlight rings, annotation bubbles) is composited either server-side before streaming, or rendered as a separate layer on the client using the same bounding-box coordinates

**Why it's powerful:** The user never loses context — planning panel on the left, live agent session on the right. Feels like watching a bilingual paralegal fill out the form for you in real time.

**Complexity:** Medium-high. Main challenges are frame rate (targeting 10-15fps for demo quality), latency, and overlay compositing across two separate rendering contexts. Doable post-hackathon with a dedicated sprint.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Orchestrator | Python |
| Browser agent | `browser-use` (pip install browser-use) |
| LLM | Anthropic Claude Sonnet 4.6 via `ChatAnthropic` |
| STT | OpenAI Whisper API, streaming mode |
| TTS | ElevenLabs Multilingual v2 (best Mandarin quality) |
| Overlay UI | React + Tailwind + Framer Motion + Floating UI |
| Overlay build | Vite → single JS bundle |
| Overlay injection | `page.add_init_script()` via browser-use's exposed Playwright page |

---

## UI — The Overlay

The real government website is visible underneath. A transparent overlay layer (`pointer-events: none`) is injected on top with four components:

### `<HighlightLayer>`
Glowing rings rendered around whichever form field the agent is currently filling. Positions derived from DOM bounding boxes — no computer vision needed.

### `<AnnotationBubble>`
Chinese context cards that pop up next to judgment fields. Positioned via Floating UI. Contains the field name in Chinese, an explanation of the trade-off, and (when in clarification mode) the question being asked.

### `<VoicePanel>`
Persistent sidebar showing:
- Current agent status in Chinese ("正在填写企业名称...")
- Voice input status (listening / processing / speaking)
- Conversational history

### `<ProgressIndicator>`
Step counter showing position in the workflow (e.g., Step 3 of 6).

### Animation
Framer Motion throughout — highlight rings animate in/out, annotation bubbles slide and fade, voice panel state transitions. This polish is what makes the overlay feel like a product instead of a debugger.

---

## The Clarification Mechanism

All judgment-field clarifications happen in **Phase 1** (the Next.js planning UI) before browser-use starts. This eliminates the async tool-hook risk entirely.

Flow:
1. Claude extracts what it can from the user's initial description
2. For each missing or ambiguous judgment field, the planning UI asks a follow-up question in Chinese with context
3. User answers by voice or text
4. All answers are compiled into a complete structured data payload
5. User confirms, clicks handoff button — browser-use receives the full payload and runs without interruption

**If unexpected clarifications arise mid-form** (e.g., a field the script didn't anticipate): Python sends an event to the Next.js UI via WebSocket, pauses browser-use, and surfaces the question in the planning panel. User answers, response is sent back, browser-use resumes.

This keeps the mid-flow pause capability as a fallback without depending on it for the happy path.

---

## Pre-Tuned Judgment Fields (Illinois LLC)

| Field | Chinese Question | Context Provided |
|-------|-----------------|-----------------|
| Management structure | 管理结构：由经理管理还是由成员管理？ | 餐馆通常选择成员管理，因为您是唯一的所有者 |
| Fiscal year end | 财政年度结束月份 | 大多数小企业选择12月 |
| Registered agent | 注册代理人 | 可以是您自己，也可以是专业服务 |
| Principal office address | 主要办公地址 | 您的营业地址 |

---

## Build Schedule (8 hours, 3 people)

### Hour 1 — Setup & Sync (all 3)
- [ ] `pip install browser-use && playwright install chromium`
- [ ] Run `apply_to_job.py` example successfully
- [ ] Swap `ChatOpenAI` → `ChatAnthropic(model='claude-sonnet-4-6')`
- [ ] Confirm access to underlying Playwright page object from browser-use's `Browser`
- [ ] Hello-world overlay injection into any page

### Hours 2–4 — Parallel Workstreams

**Person A — Browser-use integration**
- [ ] Structured data flow (user data → browser-use task description)
- [ ] Custom clarification tool with async pause test
- [ ] Illinois SOS site walkthrough: document every screen, every field
- [ ] Note any captchas or auth gates
- [ ] First browser-use run on the real .gov site

**Person B — Next.js planning UI + overlay**
- [ ] Planning phase chat interface (voice + text input, Chinese)
- [ ] Judgment-field clarification cards with Chinese context
- [ ] Confirmation summary screen
- [ ] "开始申请" handoff button → POST to Python backend with structured data
- [ ] WebSocket client for receiving mid-flow clarification requests from Python
- [ ] Overlay bundle (injected into .gov site):
  - [ ] `HighlightLayer` component
  - [ ] `AnnotationBubble` component with Floating UI positioning
  - [ ] `VoicePanel` sidebar
  - [ ] `ProgressIndicator`
  - [ ] Framer Motion animations
  - [ ] Vite build → single JS bundle
  - [ ] Integration test: inject bundle into a test page via Playwright

**Person C — Voice loop**
- [ ] Whisper streaming transcription (Python SDK)
- [ ] Claude intent extraction with structured outputs (single call → all field values as JSON)
- [ ] ElevenLabs TTS, Multilingual v2
- [ ] Pre-cache standard responses (intro, close, common clarifications)
- [ ] End-to-end voice test: speak → transcript → structured JSON → TTS response

### Hours 5–6 — Integration
- [ ] Wire overlay state updates to browser-use action events
- [ ] Wire voice input back to clarification tool
- [ ] End-to-end first run (expect this to break; budget buffer here)
- [ ] Fix blocking issues

### Hours 6–7 — Polish
- [ ] Latency optimization: voice-end → overlay-render must feel sub-second
  - Front-load intent extraction (one Claude call, instant JSON)
  - Trigger overlay render the moment response returns, before browser-use finishes clicking
- [ ] Animation timing tuning
- [ ] Record Chinese voice clips with native speaker
- [ ] Script exact demo flow word-for-word

### Hour 7–8 — Demo Prep
- [ ] Record demo video (pre-recorded = reliable demo backbone)
- [ ] Build slides
- [ ] Dry run x2

---

## Risk Log

| Risk | Mitigation |
|------|-----------|
| browser-use async tool hooks don't support pause | Plan B: front-load all clarifications before browser-use starts |
| CSP on Illinois SOS blocks overlay injection | Launch browser with `--disable-web-security`, or use Chrome extension instead of init script |
| Voice → action latency too slow | Batch intent extraction; render overlay on response, not on field fill |
| .gov site breaks automation (captchas, dynamic JS) | Pre-record successful run as demo backbone; live walkthrough only if asked |
| Synthesized/non-native Chinese voice undercuts demo | Use real native speaker for recording — judges who speak Chinese will notice |

---

## Scope Constraints (do not generalize during build)

- One state: Illinois
- One entity type: single-member LLC
- One language pair: English ↔ Mandarin Chinese
- One demo flow

The pitch handles generalization: "browser-use can navigate any English form it hasn't seen before — LLC filing is the canonical example because it's high-stakes and the asymmetry is obvious."

---

## Pitch (30 seconds)

> "Filing an LLC in Illinois requires understanding 40+ English-language decisions, each with consequences most first-time founders don't know. Native-born founders Google their way through; immigrant founders pay bilingual lawyers $1,500–3,000 or skip incorporating entirely — losing access to business banking, contracts, and liability protection. We built an agent that operates the English filing system while explaining each decision in your language, with the context a lawyer would give you. Watch a Chinese-speaking restaurant owner file an LLC by voice in 3 minutes."

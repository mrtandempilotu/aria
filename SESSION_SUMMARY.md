# Session Summary — 2026-12-17

## Goal
Recreate the clarasocial.com landing page (Turkish) as an editable Next.js app, using the
JCodesMore/ai-website-cloner-template workflow, under the user's own brand (not "Clara").

## Done
- Cloned the template into `site/` (origin remote removed), installed deps (Node 24.11).
- Inspected the source in Chrome at 1440px: fonts (Inter body/headings, Poppins logo),
  brand gradient (#e1306c → #c13584 → #833ab4 → #5851db → #405de6), cream body with
  radial-gradient mesh, glass prompt box, 4-column auto-scrolling post gallery,
  3 split feature cards, 2-row testimonial marquee, FAQ accordion, gradient final CTA, footer.
- Built every section as components in `src/components/sites/landing/`; all copy and data in
  `src/config/site.ts`. Brand: **Aria** (chosen by user 2026-12-17; was placeholder "Viralo").
- Verified: desktop + 375px mobile, products dropdown, mobile menu, FAQ accordion,
  no horizontal overflow. `npm run lint`, `typecheck`, `build` all pass.
- Fixed: announcement bar (z-50) covered the mobile menu header → set to z-0;
  mobile photo button wrapped → short label on mobile.

## Deliberately NOT copied
Clara name/logo, real customer testimonials, company/legal text and Clara's own images.
Gallery and mockups are CSS-gradient placeholders; testimonials are labelled "Örnek Müşteri".

## Pricing section (added 2026-12-17)
- Mirrors Clara's /pricing layout: yearly/monthly toggle, 4 plan cards (İşletme = önerilen), agency card below.
- Placed on the homepage between Testimonials and FAQ; nav "Fiyatlandırma" anchors to it.
- Prices are placeholder TL values (yearly ≈ 50% off), edit in `src/config/site.ts`.
- Verified desktop + mobile, toggle works, `npm run check` passes.

## Decision: Aria becomes a SaaS product (2026-12-17)
- User will sell Aria to other businesses, like Clara. Full plan: `ROADMAP.md`.
- Supabase: org "textil" is at its 2-free-project limit. User created project
  `kuxqxtcxmivxeztqlxzk` in another org; the Supabase connector is only authorized for "textil",
  so it gets "permission denied". User must re-authorize the connector to include the new org.
- Default stack picks (not yet confirmed by user): Claude API for chat, fal.ai for image/video,
  iyzico for payments (Phase 3), Vercel hosting.
- Added project-scoped Supabase MCP server to `site/.mcp.json` (project_ref kuxqxtcxmivxeztqlxzk).
  Awaiting user OAuth via `claude /mcp` (opened in Terminal tab). Optional agent-skills install skipped.

## Faz 1 — offline part (2026-12-17)
- Supabase MCP authenticated in CLI (project `kuxqxtcxmivxeztqlxzk`, `site/.mcp.json`), but THIS desktop
  session can't see it (servers load at session start). Next DB work must happen in a new session opened
  in the project folder. Project files currently live in the app's temporary session folder → move to a
  permanent folder (e.g. Documents\Aria) before relying on them.
- Wrote `supabase/migrations/20261217000000_init.sql` (NOT applied yet): profiles, businesses, uploads,
  posts, generations, messages, credit_ledger + credit_balances view, signup trigger (+30 credits),
  RLS on all tables, private storage buckets `uploads` / `posts`.
- Built `/app` studio (Clara layout): chat left, Gönderiler/Takvim/Öne Çıkar right, photo upload (local
  blob previews), post grid + preview. Runs on a scripted DEMO assistant (`src/lib/studio/demoAssistant.ts`),
  labelled "Demo modu". Hero brief → sessionStorage → first chat message. `brand.appUrl` = `/app`.
- Verified end to end in browser; lint, typecheck, build pass. `.env.example` added (keys filled by user).

## Moved to permanent folder (2026-12-17)
- Project now lives at `C:\Users\mrtan\aria\site` (repo root = `site/`).
- Recreated files the app didn't copy: `site/.mcp.json` (Supabase), `site/.claude/launch.json` + root
  `.claude/launch.json` (preview "aria-dev"), `site/.claude/commands/clone-website.md` (from template repo).
  Reinstalled `node_modules` (npm ci). `npm run check` passes. No `.git` yet (old template history dropped).
- `next.config.ts`: set `turbopack.root` (a stray package-lock.json in the home folder confused root detection).
- Dev server: run `npm run dev` in `site/` (port 3000).

## Higgsfield (video/image provider) — 2026-12-17
- Decision: Higgsfield Developer API (pay-as-you-go USD, min $5 top-up, separate from higgsfield.ai web credits) replaces fal.ai.
  Rates (Higgsfield blog, Sep 2026): Seedance 2.5 ≈ $0.0738/s (10 s ≈ $0.74), Kling 2.5 $0.042/s, images ≈ $0.003–0.006.
- `src/lib/higgsfield/client.ts`: dependency-free client (upload, estimate, submit, status, waitFor). Auth `Authorization: Key ID:SECRET`.
  Response has NO cost field → use `POST /estimate/{model}` before submitting and store it in generations.cost_usd.
- `scripts/first-video.mjs`: quotes by default; `--compare` quotes all models; `--model=kling25|kling26|grok15|seedance25`; `--yes` generates. Default video model = Kling 2.5 Turbo Standard (cheapest, ~$0.042/s, no audio). Registry `VIDEO_MODELS` in lib/higgsfield/client.ts.
- Planned: model_prices table + daily margin/balance alert (user agreed concept, not built).
- `src/lib/studio/videoPlan.ts`: Claude (claude-opus-5-5, effort medium, structured output via zod, server-side fallback "default")
  looks at the photo + business text → { photo_summary, scene (content language, shown/editable), model_prompt (always EN, hidden, sent to video model), hook,
  caption, hashtags, call_to_action } — all customer-facing text in CONTENT_LANGUAGES (default tr; en/de ready for international). Script: `--business="..." [--request="..."] [--lang=tr]`.
- Script loads `.env.local` itself and OVERRIDES process env: the user's Windows user-level ANTHROPIC_API_KEY is invalid (401).
  Next.js does not override existing env vars → that stale Windows variable must be removed/updated before the app uses Claude.
- REAL Higgsfield quotes (estimate endpoint, 2026-12-17, 10 s video): Kling 2.5 Turbo Std 720p $0.315 ($0.0315/s) — default;
  Kling 2.6 Pro sound on $1.332 ($0.1332/s, off $0.0666/s); Grok 1.5 480p $0.81; Seedance 2.5 720p $2.647 ($0.2647/s — blog's
  $0.0738 was wrong/promo). Some models answer estimate with a `pricing_description` text; estimateUsd() parses rate × duration.
- Both keys in .env.local verified working (Anthropic models list 200, Higgsfield estimate 200).
- FIRST REAL VIDEO (2026-12-17): photo Downloads/fethiye-bilardo-fotograflar/52 → site/bilardo.jpg; Kling 2.5 Turbo Std,
  10 s, $0.315, 127 s render, 828×1108 (3:4, follows photo), silent. Faces kept, natural motion; cue/ball physics slightly off.
  Output in site/output/ (gitignored). Claude plan cost a few cents. Added rule: never invent offers/discounts not in brief.
- Audio decision (user): videos must have sound but native-audio models too pricey → plan: silent Kling 2.5 + Turkish TTS
  voiceover (Claude writes script) + royalty-free music, muxed with ffmpeg (installed at C:/ffmpeg/bin). Compare TTS vendors.
- STUDIO LIVE (2026-12-17): /app now real. POST /api/video (photo+business+request → Claude plan → Higgsfield submit, returns
  requestId + Turkish plan; model_prompt stays server-side), GET /api/video/[id] (status + videoUrl). Studio.tsx polls every 5 s,
  ContentPanel plays video + caption/hashtags + download. liveGuard.ts blocks generation in production unless ARIA_LIVE_GENERATION=1
  (no auth/credits yet). demoAssistant.ts replaced by lib/studio/assistant.ts. Free paths verified (400 validation, status 200);
  full browser upload→video run not yet done by me.

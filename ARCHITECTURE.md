# Architecture

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4. Static single page (`/`).

- `src/config/site.ts` — single source of truth: brand, nav, all Turkish copy, FAQ,
  testimonials, gallery data. Change content here, not in components.
- `src/app/layout.tsx` — fonts (Inter + Poppins via next/font), `lang="tr"`, SEO metadata.
- `src/app/globals.css` — template tokens + landing tokens/effects at the bottom
  (brand gradient, `.glass`, `.mesh-card`, `.final-cta-bg`, gallery/marquee keyframes,
  reduced-motion fallback). Original kept at `docs/research/landing/globals.css.bak`.
- `src/app/page.tsx` — composes sections in order.
- `src/components/sites/landing/`
  - `Logo.tsx` (Logo, Sparkle), `BrandButton.tsx` — shared
  - `AnnouncementBar`, `Header` (client: dropdowns, mobile menu), `Hero` (client: typewriter placeholder)
  - `PostGallery` (CSS infinite columns), `Features` + `FeatureVisuals` (prompt / schedule / WhatsApp phone mockups)
  - `Testimonials` (CSS marquee, pauses on hover), `Pricing` (client: yearly/monthly toggle, 4 plans + agency), `Faq` (client accordion), `FinalCta`, `Footer`
- `docs/research/landing/` — source reference screenshots.
- `ROADMAP.md` — SaaS product phases and stack decisions.
- `supabase/migrations/` — SQL schema (Faz 1 init, not yet applied).
- `src/app/app/page.tsx` + `src/components/app/` (Studio, ChatPanel, ContentPanel) — studio app; `src/lib/studio/` types + demo assistant (to be replaced by API routes).
- `.env.example` — required env vars.
- `.mcp.json` — project-scoped Supabase MCP server (project kuxqxtcxmivxeztqlxzk).
- Dev preview config: `../.claude/launch.json` (`landing-dev`, port 3000).

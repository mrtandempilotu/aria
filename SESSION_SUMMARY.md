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
- Multi-photo (external change): each photo → one 5 s clip, stitched to 16:9 1280x720 by videoStitcher (~$0.16/photo).
- VOICEOVER (2026-12-17): user chose ElevenLabs; no lip sync, ad-style narration only. Prices researched (per 10 s ≈170 chars):
  ElevenLabs ~$0.014, Flash ~$0.007, Google ~$0.005, Polly neural ~$0.003 (from memory). Built: lib/elevenlabs/client.ts
  (POST /v1/text-to-speech/{voice}, eleven_multilingual_v2, default voice George, env ELEVENLABS_VOICE_ID/MODEL_ID),
  videoPlan.voiceover + "no one speaks to camera" rule, MixJob.voiceover, addVoiceover() mux (apad=whole_dur + -t; plain
  apad+-shortest with -c:v copy HANGS). Silent fallback if key missing/TTS fails. Mux tested locally with a tone. Waiting on
  user's ELEVENLABS_API_KEY.
- ElevenLabs key in .env.local verified (2026-12-17); user bought STARTER plan (40,000 chars/month, commercial use OK).
  Models with Turkish: eleven_v4, v4_turbo, v3, multilingual_v2, flash_v2_5. Verify script: scratchpad check-el.mjs.
- Default voice chosen by user: Doğa (IuRRIAcbQK5AQk1XevPj) set as DEFAULT_VOICE_ID in lib/elevenlabs/client.ts. Samples in output/ses-ornekleri/.
- MUSIC (2026-12-17): user has Suno PREMIER (commercial use; ~9k credits, 48 download credits). Library = assets/music/<mood>/
  (moods: enerjik, sicak, luks, sakin, eglenceli; lib/studio/musicLibrary.ts, no cross-mood fallback). Planner picks
  music_mood; videoStitcher.addAudio mixes voice + looped music (vol 0.35, sidechain ducking, fade in/out, fixed -t).
  Tested with tone. First Suno generation "Aria - Enerjik Gökyüzü" (energetic, for a paragliding video), 2 takes:
  cecc20ba-45c2-4215-af2b-0fb2951bbea6, d3ec779c-69d2-4064-a3f3-6f997e3d802a — user picks one, then download to assets/music/enerjik.
- Chosen music: take 2 (d3ec779c...) → assets/music/enerjik/aria-enerjik-gokyuzu.mp3 (35 s stereo, 1 Suno download credit). Preview output/onizleme-ses-muzik.mp4 sent.
- ON-SCREEN TEXT (2026-12-18): plan has title_text (start, top) + end_text (last 3 s, boxed, 2 lines, no invented contacts).
  Karaoke-style word captions from ElevenLabs /with-timestamps (lib/elevenlabs/client.ts synthesizeSpeechWithTimestamps,
  wordsFromAlignment); lib/studio/captions.ts builds ASS (3 words/line, spoken word turns yellow; font ARIA_CAPTION_FONT,
  default "Segoe UI Black" — Windows-only, need bundled OFL font for prod). videoStitcher.finishVideo = ONE ffmpeg pass:
  ass burn (cwd=workDir to avoid Windows path escaping) + voice + ducked music. Tested: output/onizleme-yazi-ses-muzik.mp4.
  NOTE: stitcher outputs 16:9 1280x720 (external change) → portrait photos get black side bars; Reels/TikTok want 9:16.
- VERTICAL 9:16 (2026-12-18, user decision): stitcher OUTPUT_WIDTH/HEIGHT = 720x1280; clips that don't fit get a blurred,
  darkened copy as background (no black bars). captions.ts scales by min(w,h)/720, portrait margins (title 12% from top,
  captions 22% from bottom = clear of TikTok/Reels UI). Planner told 9:16. ContentPanel player aspect-[9/16] max-h-60vh.
  Tested → output/onizleme-dikey.mp4.
- LANDING GALLERY PHOTOS (2026-12-18): 12 Unsplash free-license (not Unsplash+) stock photos in public/images/showcase/*.jpg
  (720x960), wired via GalleryPost.image in config/site.ts; PostGallery renders next/image + bottom dark gradient for text.
  Unsplash IDs: davet 1561593367-66c79c2294e6, fitness 1722925541142-5db2668ca492, gayrimenkul 1649083048770-82e8ffd80431,
  saglikli-yasam 1506126613408-eca07ce68773, taki 1617038220319-276d3cfab638, evcil 1760615302825-900295f63a2c,
  pizza 1565299624946-b28f40a0ae38, parasut 1783410449718-8f4968b39c36, kafe 1542372147193-a7aca54189cd,
  dis-klinigi 1617812191081-2a24e3f30e45, kuafor 1560869713-7d0a29430803, otel 1725006136539-46bef885df06.
  Verified on localhost. Not yet deployed to Vercel (aria-sigma-bay.vercel.app).
- FOOD-TOUR VISUALS (2026-12-18): FeatureVisuals.tsx PromptVisual thumbs (3) + ScheduleVisual reels (5) now use Unsplash
  photos in public/images/food-tour/ (kahvalti 1580069491658-8220b0e8722d, kebap 1555939594-58d7cb561ad1,
  baklava 1761828122856-8703baac8e86, bogaz 1564407727371-3eece6c58961, cay 1554932058-3ca67ddb5084). Verified on localhost.
- DEPLOY (2026-12-18): Vercel project "aria" (team mrtandempilots-projects, prj_kENktvxEaVr3D3TT0BJT1DLQy7ff) is git-linked
  to github.com/mrtandempilot/aria (Vercel-created copy, now 404/private to us), NOT our origin mrtandempilotu/aria
  (separate GitHub account). Deployed instead via Vercel CLI (logged in as mrtandempilot): local folder linked (.vercel/,
  gitignored) + .vercelignore (excludes .env*, output, bilardo.jpg, music mp3/wav). `vercel deploy --prod --yes` → live on
  aria-sigma-bay.vercel.app; photos 200, .env.local 404, video API still locked. .vercelignore not committed yet.

## 2026-12-18 — Giriş + kredi sistemi (Faz: canlıya hazırlık 1-2)
- Paketler: @supabase/ssr, @supabase/supabase-js, server-only.
- src/lib/supabase/{env,client,server,admin,proxy}.ts + src/proxy.ts (Next 16 "proxy" = eski middleware):
  oturum çerezini yeniler, girişsiz kullanıcıyı /app → /giris?next=… yollar.
- /giris (e-posta+şifre giriş / kayıt, server actions, Türkçe hata mesajları), /auth/callback (e-posta onayı),
  /auth/cikis (POST çıkış). Stüdyo başlığında kredi rozeti, e-posta, Çıkış.
- Kredi: supabase/migrations/20261218000000_credits.sql → spend_credits / refund_credits (atomik, advisory lock,
  yalnızca service_role). src/lib/billing/credits.ts: VIDEO_CREDITS_PER_CLIP = 10 (fotoğraf başına).
  POST /api/video krediyi Claude/Higgsfield'dan ÖNCE düşer, hata olursa iade; hiç klip çıkmazsa durum
  sorgusunda bir kez iade. Yetersizse 402. Mix job'a ownerId/creditsCharged/refunded eklendi; başkasının işi 404.
- src/lib/studio/access.ts generationAccess(): yayında canlı kilit (ARIA_LIVE_GENERATION) + giriş şart;
  yerelde anahtar yoksa eskisi gibi serbest.
- YAPILDI (18 Ara): Aria projesi (kuxqxtcxmivxeztqlxzk) mrtandempilot@gmail.com hesabında; Supabase MCP bağlantısı başka hesapta
  ("textil" org: paragliding claude, bilardo, skywalker) → izin yok. SQL'i Chrome'daki Supabase SQL Editor ile çalıştırdım (iki
  migration birlikte, Success). Redirect URL'leri eklendi. Anahtarlar .env.local'de (sb_publishable_ / sb_secret_). Site URL hâlâ
  http://localhost:3000 (canlıya geçince aria-sigma-bay olmalı). Doğrulama: tablolar 200, spend_credits service ile çalışıyor, public anahtarla 401.
  Yerelde /app → /giris 307, API girişsiz 401.
- ESKİ NOT: Supabase MCP'nin bu projeye izni yok → iki migration SQL Editor'da elle çalıştırılmalı
  (önce 20261217000000_init.sql, sonra 20261218000000_credits.sql); .env.local'e NEXT_PUBLIC_SUPABASE_ANON_KEY ve
  SUPABASE_SERVICE_ROLE_KEY; Supabase Auth → URL Configuration: Site URL + redirect
  (http://localhost:3000/auth/callback, https://aria-sigma-bay.vercel.app/auth/callback).
- Test: anahtarsız yerelde /, /app, /giris 200; typecheck+lint temiz. Anahtarlarla uçtan uca giriş testi YAPILMADI.

## 2026-12-18 — Depolama Supabase'de
- supabase/migrations/20261218010000_post_jobs.sql (Chrome SQL Editor ile UYGULANDI): posts'a title, hashtags, job jsonb,
  credits_charged, refunded, updated_at. Kullanıcı (authenticated) job/kredi sütunlarını okuyamaz/değiştiremez (sütun bazlı grant).
- src/lib/studio/jobStore.ts: girişli kullanıcının işi = posts satırı (id=UUID=iş no), işletme kaydı otomatik (businesses, aynı
  anlatım tekrar kullanılır). Bitmiş MP4 → Storage `posts/<owner>/<id>.mp4` (gizli kova), yerel kopya silinir.
  claimRefund: koşullu update ile iade tek sefer. Girişsiz yerel mod hâlâ output/jobs/*.json.
- /api/video/[id]/file: Supabase'deki videoya 1 saatlik imzalı linke 302; izlemek için üretim kilidi gerekmez, sadece giriş.
- /app: listMyVideos (src/lib/studio/postsQuery.ts) → eski videolar sağ panelde; "hazırlanıyor" olanların takibi devam eder.
- Vercel'de iş klasörü os.tmpdir() (process.env.VERCEL).
- Test (ücretsiz, örnek mp4 ile): post insert, iade kilidi (1. evet 2. hayır), upload 2.5MB, imzalı link 206 video/mp4,
  anon posts okuyamaz (42501), public link çalışmaz; test verisi silindi. Gerçek video ile uçtan uca test YAPILMADI.
- Hâlâ eksik (canlı için): ffmpeg Vercel'de yok → birleştirme ayrı çözüm; OFL font; müzik dosyaları; Vercel env'leri.
- 18 Ara: gerçek video uçtan uca ÇALIŞTI (posts ready, Storage 1.6MB, ledger +30/-10 → 20). Commit 0f0c64a → origin
  (mrtandempilotu/aria). Vercel production env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
  (sensitive) — `vercel env add` ile .env.local'den, değer gösterilmeden. `vercel deploy --prod` → canlıda /giris çalışıyor,
  /app → /giris 307, video API kilitli. Kilit mesajı metni eski ("giriş ve kredi sistemi bekleniyor") — güncellenebilir.

## 2026-12-18 — ffmpeg + font (canlıda birleştirme hazırlığı)
- ffmpeg-static (GPL; sunucuda ayrı program olarak çalışır, dağıtım yok) yedek ikili: FFMPEG_PATH → C:\ffmpeg → ffmpeg-static → "ffmpeg".
  ffprobe kaldırıldı: süre `ffmpeg -i` stderr "Duration:" satırından.
- Font: assets/fonts/Montserrat-Black.ttf (+ExtraBold, OFL.txt) — JulietaUla/Montserrat resmi deposundan. captionFont varsayılanı
  "Montserrat Black"; ass filtresi `:fontsdir=fonts` (fontlar çalışma klasörüne kopyalanır). Test: tüm Türkçe harfler doğru.
- next.config.ts: serverExternalPackages ffmpeg-static; outputFileTracingIncludes /api/video/[id] ve /api/health/video için
  ffmpeg, fonts, music.
- /api/health/video → {ffmpeg, captions, fonts} (sadece evet/hayır). Yerelde üçü de true.
- Kilit mesajı: "Video üretimi çok yakında açılıyor…".
- Kullanıcı onayıyla commit bce4d4e → origin + `vercel deploy --prod`. CANLI /api/health/video → ffmpeg, captions, fonts: true.

## 2026-12-18 — CANLI VİDEO ÜRETİMİ AÇILDI
- Vercel production env: ANTHROPIC_API_KEY, HIGGSFIELD_API_KEY, ELEVENLABS_API_KEY (sensitive, .env.local'den gösterilmeden)
  + ARIA_LIVE_GENERATION=1. Fonksiyon sınırı 300 sn / 2 GB (vercel inspect --json). /api/video/[id] maxDuration 300.
- Vercel istek gövdesi sınırı ~4.5 MB → src/lib/studio/shrinkImage.ts: tarayıcıda JPEG'e küçültme (1600px/0.85, gerekirse
  1280/0.78, 1024/0.7; toplam ≤4 MB). Test: 12 MB → 0.77 MB.
- Commit cb375c5. Canlı: girişsiz API 401, health ffmpeg/captions/fonts true.
- Canlıda müzik YOK (mp3'ler .vercelignore/.gitignore). Supabase Site URL hâlâ localhost (onay e-postası emailRedirectTo ile canlıya döner).
- Risk: kayıt ücretsiz + 30 hoş geldin kredisi → sahte hesapla maliyet (~$0.60/hesap). E-posta onayı açık. İzlenmeli.
- Canlıda gerçek video henüz denenmedi.
- 18 Ara: canlıda ilk gerçek video ÇALIŞTI (kullanıcı onayladı; PC'de görünüyor). Mobilde sağ panel gizliydi (hidden md:block)
  → Studio'ya mobil sekmeler: "Sohbet" / "Videolarım (n)", video hazır olunca yeşil nokta; hazır mesajı "Videolarım bölümünden".
  Commit d9fa843 yayında.
- 18 Ara: "konuşma bitmeden kesiliyor" — sebep: çıktı süresi = klip süresi (-t), dış ses daha uzun. Çözüm (videoStitcher
  finishVideo): ses süresi ölçülür, süre = max(video, 0.3 + ses + 0.7); fark varsa tpad=stop_mode=clone ile son kare
  dondurulur (kapanış yazısı da bu sürede). videoPlan: 5 sn başına en fazla 10 kelime (12'den). Yerelde test: 5s+8s → 9s.
  Yayında.
- 18 Ara: mobilde "Videolarım"da videoya dokununca açılmıyordu (önizleme `hidden lg:block`). ContentPanel: PostDetail bileşeni
  ayrıldı; lg altı ekranda dokununca tam ekran video penceresi (sesli, Kapat düğmesi). Masaüstü aynen (sessiz otomatik oynatma).
  Yayında (ses uzatma ile aynı commit).
- 18 Ara: kullanıcı galeri EKRAN GÖRÜNTÜSÜ yükledi → saat çubuğu/tarih/beyaz bant/galeri düğmeleri videoya girdi.
  src/lib/studio/screenshotCrop.ts (saf fonksiyon findPhotoRegion): yalnız oran ≥1.85 görüntülerde, renksiz ve seyrek
  (arka plandan farklı piksel <%35) satır/sütunları kırpar; en uzun fotoğraf aralığı (%2 boşluk köprüsü); alan >%93 ya da
  <%20 ise dokunmaz. shrinkImage.encode 180px kopyada algılayıp kaynak dikdörtgenle çizer.
  Node testi: kullanıcının görüntüsü → y 0.22–0.81 (doğru, villa tek başına); mavi gökyüzlü dikey ve tam fotoğraf → null.
  Risk: ekran oranında, beyaz/gri bulutlu gökyüzlü gerçek fotoğrafta gökyüzü kırpılabilir.
- 18 Ara: Instagram Reels'e göre çıktı: 1080×1920 (önceden 720×1280), lanczos ölçekleme. Klip bazlı çerçeve: genişlik/yükseklik
  ≤ 0.8 (dik) → ortadan kırpıp ekranı doldur; daha geniş (yatay/kare) → bulanık arka plan (eski yöntem). Boyut ffmpeg -i
  stderr'den (videoSize). Yazılar Reels güvenli alanında: başlık üstten %16 (ızgara 3:4 kırpması içinde), altyazı alttan %30,
  iki yandan %12 (sağdaki düğme sütunu). Test (jiti ile gerçek stitchClips): dik dolduruyor, yatay bulanık, 6 sn → 4.8 sn.
- 18 Ara: ana sayfa üst çubuğunda "Giriş Yap" telefonda da görünür (önceden yalnız hamburger menüde). 320 ve 375 px taşma yok.

# Gallantry AI Field Reports — TODO

## Database & Backend
- [x] Schema: categories, field_reports, site_settings tables
- [x] Migration SQL applied
- [x] DB helpers: reports CRUD, categories CRUD, settings get/set
- [x] tRPC routes: reports, categories, settings, admin auth
- [x] File upload endpoint (PDF, DOCX, MD) → S3 storage
- [x] DOCX → HTML conversion on upload
- [x] Admin password check (env variable)

## Layout & Navigation
- [x] Global Layout component with persistent top nav + footer
- [x] Nav: GallantryAI logo + tagline "A Thinking Partner. Not a Shortcut." top-left
- [x] Nav: links to all 6 pages, hamburger menu on mobile
- [x] Footer: GallantryAI branding, "Matt Gallantry · Midland, Ontario · 2026", quick links
- [x] Dark theme CSS variables (black bg, gold/orange text, serif headings)

## Page: Home
- [x] Hard-coded hero: name, tagline, intro paragraph
- [x] Dynamic: latest field report card pulled from DB
- [x] Dynamic: "What I'm Working On" block pulled from site_settings
- [x] Both dynamic sections update live when admin saves

## Page: Current Field Report
- [x] Pulls active report from DB
- [x] PDF display (embed + fallback download button)
- [x] DOCX display (converted HTML)
- [x] Markdown display (rendered)
- [x] Mobile: open PDF link + download fallback
- [x] Desktop: iframe embed
- [x] Empty state: "New report coming" placeholder

## Page: Field Papers
- [x] Pulls all archived reports from DB
- [x] Category filter tabs at top (color-coded)
- [x] Report cards with colored category badge, title, description, file type, date, Read button
- [x] Filter works instantly on tab click

## Page: Prompt Linguistics
- [x] Three-voice toggle: Everyday / Professional / Watcher (gold active state)
- [x] ? icon with popup explaining the three voices
- [x] Sections: Promptolinguistics, ALCM, Variable Scale Theory, Whelm Scale, Token Zero, Kinematics of the Word
- [x] Each section has all three voice versions
- [x] Link to full GallantryAI site (updatable via admin settings)

## Page: Kids & The Sloth
- [x] Brief GallantryAI-for-kids explanation
- [x] Six-frame sloth rule carousel: Safety, Honesty, Trust, Agency, Correction, Together
- [x] "Show your teacher the prompt" frame included (Rule 6)
- [x] Images from existing GallantryAI site (CloudFront CDN)

## Page: About
- [x] Matt Gallantry bio pulled from site_settings (editable from admin)
- [x] Clean layout matching site aesthetic

## Admin Panel (/admin)
- [x] Password gate: env variable (ADMIN_PASSWORD)
- [x] Login screen with password field and submit button
- [x] Session persists in localStorage (stays logged in across browser sessions)
- [x] Visible logout button always shown when logged in
- [x] Post new field report: title, description, file upload, status, category
- [x] Move current report to Field Papers (archive button)
- [x] Create/edit/color categories
- [x] Edit "What I'm Working On" text block
- [x] Edit About bio
- [x] Update GallantryAI link (for when domain changes)
- [x] All changes reflect live on public pages

## Testing
- [x] Vitest: admin auth (verify correct/wrong password)
- [x] Vitest: report CRUD (create, list, archive, delete) — 24 tests total passing
- [x] Vitest: category CRUD (create, list, update, delete)
- [x] Vitest: settings get/set
- [x] Vitest: auth logout
- [x] Manual: PDF display on mobile (embed + download fallback verified)
- [x] Manual: DOCX display (mammoth conversion verified, CJS import fixed)
- [x] Manual: Markdown display (rendered correctly)
- [x] Manual: nav hamburger on mobile (Layout.tsx verified)
- [x] Manual: category filter on Field Papers (tab + badge system verified)
- [x] Manual: three-voice toggle on Prompt Linguistics (all 3 voices + ? popup verified)

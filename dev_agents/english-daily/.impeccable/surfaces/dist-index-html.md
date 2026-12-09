---
version: 1
slug: "dist-index-html"
primary_target: "dist/index.html"
related_targets: ["dist/styles.css","dist/focus.css","dist/app.js","dist/discovery.js","dist/session.js","dist/cloud-notebook.js","dist/learning-loop.mjs"]
---

# Editorial English journal

Mode: Operate with a Read surface. Code-led replacement world. User asks for a more sophisticated New York magazine feel and font choice, then explicitly says to remove filler words/buttons and keep core functions. This authorizes the visual replacement and control consolidation; the existing commit/push instruction remains in scope. No image comp is approved and no separate decision-page selection is claimed.

THESIS: A short article, one question, one's own words, and useful feedback. The typography carries the editorial character; controls recede.
OWN-WORLD: Type-foundry specimen discipline applied to a literary magazine spread: warm paper, black ink, Lora Bold headlines, SemiBold questions and Medium reading/writing, ruled divisions and small system UI labels. No cards, colored panels, shadows or decorative illustrations.
STORY: Read and write together; collapse the article with one reversible control. Open help or another question only when needed. One AI feedback action saves the original and starts assessment, then a separate revision is saved. Library and history remain the only navigation destinations.
FIRST VIEWPORT: Centered typographic One Page masthead, date on the left and library/history on the right. Below, an unboxed article on the left and one question with a generous text field on the right, separated by a fine rule. The feedback action aligns with quiet saving/word-count status. Mobile has a compact masthead, reachable article toggle, then article and question.
FORM: Inherited world seed:5db94361657879a6, assigned own candidate 5. Grounded list: literary journal, Sunday city magazine, fashion editorial, book review, type-foundry specimen, arts quarterly, letterpress correspondence. Candidate 5 provides type hierarchy and structural restraint within the user's magazine brief. Catalog challengers: variable font specimen (competitive; matches typographic identification, keep a disciplined type scale), Crouwel grid (declined; retain alignment discipline), cassette J-card (declined; retain compact information grouping), midnight transit map (declined; retain clear routing), Emigre bitmap (declined; retain deliberate lettering), streaming title wall (declined; retain decisive hierarchy). No challenger motif or marketing layout is copied.
QUALITY BAR: New York Magazine and The New Yorker homepages inspected in browser on 2026-12-08; evidence /tmp/english-magazine-reference-1.png and -0.png. These are reference observations, not fidelity comps. The type-foundry challenger reference is https://impeccable.style/worlds/cards/variable-font-specimen.webp. The initial Bodoni/Source pairing was rejected by the user as too thin. The bounded readability correction uses Lora 700/600/500, darker small labels and no layout changes. Storytelling animation and pink palette suggestions remain excluded from the writing task.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Scope and removals

Remove the extra finish/review-request step, preview/edit tabs, print/export chrome, repeated dates/arrows/today control, quota message, Korean checkbox, reading-title collapse, duplicate writing buttons, routine explanatory/status paragraphs and feed diagnostics. Keep a date picker in history, Ctrl/Cmd+P prose printing, emergency text export when browser storage fails, optional learning help, interest settings, saved articles, original/revision history and versioned RAG. Article-level like/dislike/difficulty controls are removed; interest calibration and difficulty preferences remain. Existing stored feedback is retained.

Originals, saved answers and article versions must not be lost. No paid API calls are needed for UI verification. Fonts are self-hosted from Google Fonts' OFL sources with licenses in dist/fonts. No shipping raster assets. Personal writing, credentials and review captures stay untracked.

## Finish evidence

20 unit checks and the consolidated browser regression passed. Browser coverage includes one-click feedback/retry/cache, short qualitative versus longer scored reviews, immutable original and legacy four-answer restoration, revision race protection, late responses, RSS preferences/calibration/bookmarks/errors, prepared-reading offline restoration, history/date/recall, fonts and 320–1440px layouts, one-page A4 output, storage-failure export, and origin/secret isolation. Browser AI responses are fixture data; no new paid AI calls were made.

The prior magazine review returned `ship`, but the user subsequently rejected the thin typography: “글씨 폰트 너무 연해서 보이지도 않고”, “글씨 폰트 더 두꺼운면서 괜찮은거 없어?” That earlier verdict does not approve the corrected typography. A fresh independent review of eight Lora captures found no material visual fix. After the documented font, color, and disabled-state references were corrected, its final disposition was `ship`.

The correction loads one self-hosted Lora variable font with OFL licensing. Ink is #1d1b19 and muted text #4f4842; body/input weight is 500, questions 600, headlines 700. System Korean controls inherit 500 and primary buttons use 600. The 12px metadata increases to 13px and 13px controls to 14px. Disabled text remains opaque. All 12 consolidated browser regression groups passed again with these fonts, including 320–1440px layouts and one-page A4 prose, with no paid API calls.

All eight current article titles also fit at 320px and at a 720px viewport with device scale factor 2 (200% reflow-equivalent check); a blocked-font fallback check stayed visible without horizontal overflow. The final print-only check confirmed one-page A4 output with the 700 title. The scoped type scan returned 14 advisory `design-system-font-size` findings for existing responsive and secondary roles (15, 17, 18, 25, 26, 27, 30, 35, 39, 44, 46px); DESIGN.md explicitly documents their purpose, so no arbitrary size changes or suppressed findings were introduced. Computed contrast on warm paper is 16.19:1 for ink and 8.47:1 for supporting text.


## Reduced controls and invited-account extension

The user asked for fewer visible buttons, daily online use with a spouse, durable records, and an eventual public release. Supabase Auth/PostgreSQL plus Railway is the approved first-deployment direction. This extends the inherited editorial world; it does not introduce a new visual world or an approved raster comp.

Hints use a 44px icon beside the question and open an inline ruled explanation. The quiet add-question action appears only after the current answer contains text. One filled AI feedback action remains on the writing surface. Account/export/logout controls live inside a history disclosure. The reading/writing grid uses auto/1fr rows so removed controls do not leave an enlarged header gap.

Invited login and startup retry use the same paper, ink, Lora and system UI type. The native conflict dialog identifies the date/topic and compares drafts, revisions and differing original snapshots. Its heading and choices stay visible while a labeled keyboard-scrollable region contains the comparison. Opening focuses the heading and resets scroll; Escape retains both versions and leaves a compact recovery action. A changed authentication identity hides private content and blocks writes from the previous account until reload.

Cloud drafts have an account-scoped browser cache, server revisions and explicit stale-write resolution. JSON export includes unsent local drafts and identifies a local-only fallback. These are implemented behaviors, not an automated backup or restore service. The core learning loop remains read, write, feedback and revise.

Local verification: 25 unit tests passed, including actual PostgreSQL-engine RLS isolation, transactions, notebook compare-and-swap, request caps and the asynchronous Agent retrieval flow. The isolated production-dependency package passed real HTTP, static asset, local storage and fail-closed cloud-configuration checks. Browser authentication and AI responses are fixtures; actual Supabase/Railway accounts and deployment are not connected. No new paid AI call was made. Both browser suites passed 12 groups each. The cloud suite includes focused modal opening, keyboard comparison scrolling, unsent-draft export, changed-session write blocking, and hiding an open comparison on account change or expired authorization. The independent finish reviewer returned `ship` after the modal and session fixes. This verdict covers the local UX and fixture evidence, not an operating deployment.

## Returning writer · 2026-12-08

THESIS: Opening the journal leads directly to today's words or one's unfinished thought; the reason to return is visible in actual revisions and personal recall.
OWN-WORLD: Preserve the incumbent paper, Lora 700/600/500, ink and ruled composition. Extend familiar disclosures and prose columns without a landing page or new decorative assets.
STORY: Resume the latest unfinished prior entry; otherwise optionally recall one due practice from personal feedback. Write, receive feedback and save a self-authored revision. History shows this before/after and dated notebooks/recalls; dates are assigned learning dates, not measured activity timestamps.
FIRST VIEWPORT: The existing masthead and reading/writing spread remain. At most one compact return cue appears above it. The existing reading toggle becomes `바로 쓰기`; returning drafts begin with reading collapsed. Saved revisions and history use two prose columns, stacked on mobile. The notebook strip uses seven labeled learning dates, not a score or streak.
FORM: Ordinary extension of seed:5db94361657879a6, assigned own candidate 5. No visual-world replacement or approved comp. The signature interaction is a saved personal rewrite becoming a visible comparison and a future recall question. Motion retains existing state-only transitions.
QUALITY BAR: Public desktop pages of Psyche, Write & Improve and Readwise inspected at 1440px; detailed observations, citations and limitations in research/returning-writer.md. Reference images are ignored development evidence, not shipping assets.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance


Returning-writer finish evidence: 29 unit tests passed. The existing 12-group UI suite, 12-group invited-account suite and dedicated returning-writer browser checks passed with synthetic data and no paid AI calls. The cloud suite initially hit a retry-status timeout while browser suites ran concurrently; its standalone rerun passed without an application change. A short multiline comparison exposed the need for keyboard-scrollable regions independent of character count; both comparison regions are now labeled and focusable, with unchanged renders retaining their nodes. The 320px multiline keyboard check passed. The independent reviewer inspected ten required captures and returned `ship`. The one static cramped-top detector warning was not corroborated by the rendered evidence; existing type/print advisories were retained without suppressions. This ordinary extension uses the incumbent DESIGN.md and design.json unchanged, with new flows documented here and in research/returning-writer.md. No shipping raster asset was introduced. Retention, English-learning outcomes and external deployment are not asserted as verified.


## Compact discovery and preferences · 2026-12-09

Mode: Operate with Read content. This is a scoped distillation of the incumbent editorial world, not a replacement or a new comp.

THESIS: Choose one article from a short, scannable list; adjust interests without displacing that list.
FIRST VIEWPORT: Library heading and one interest-setting action, a one-line summary of selected topics and difficulty, three quiet list filters and a search icon. Three recommended articles use full, clickable titles, source links, two-line summaries and one bookmark each. Ready learning materials and feed refresh remain at the end.
INTERACTION: Open a native preference dialog to focus on topic and difficulty choices. Advanced keywords, excluded words, publishers and title calibration disclose on demand. Closing cancels unsaved form changes; calibration choices save immediately. Save errors retain inputs, successful saves update the summary, collapsed fields are preserved. Search opens with focus and closes/clears on Escape. Account changes close private dialogs.
FORM: Keep paper/ink/oxblood, Lora 700/600/500, native checkboxes, structural rules and familiar 44px targets. The compact library variant uses 28px Lora titles (24px on mobile); other writing typography is unchanged. Preference controls reuse existing field and dialog materials, with a scrolling body and persistent heading/save footer. No raster assets ship. Preserve DESIGN.md and design.json for this ordinary extension; this brief records the local component variant.
QUALITY BAR: Before-state evidence is /tmp/english-library-before.png and /tmp/english-preferences-before.png. The user's rejection concerns scanning and complexity, not the incumbent type or palette. After-state synthetic captures are .impeccable/review/discovery-*.png. No approved image comp; no claim of measured learning or retention gains.
FINISH: Fresh independent finish review and functional browser checks are required for this change. Earlier ship verdicts do not approve it.


Compact-discovery verification: 29 unit tests, 12 core UI groups, 12 invited-account groups and 10 focused discovery groups passed with synthetic data and no paid AI calls. Checks include hidden preference preservation, cancel/reset, failed and pending saves, search clearing, bookmarks, refresh recovery, account-change dialog hiding and 320–1440px layouts. The first core-UI run lost its development-server connection; after restarting the local server it passed. The cloud test's old fixed daily-title expectation was corrected to compare the actual initial title.

One manual detector run recorded an unnamed static cramped-padding warning and 17 advisories for palette/type roles. The reviewer did not corroborate the padding warning in rendered evidence; the compact type variant is documented above and prior role advisories were retained without suppression. No second detector ran. A fresh reviewer inspected the seven required final captures and both before-state captures, accepted the visual simplification, and requested one calibration-focus fix. Feedback now lives in the persistent footer without scrolling the selected title away; an 8px scroll margin keeps its outline visible. First-title and last-title 320px captures and bounds checks passed. The reviewer scored that single material fix resolved and returned disposition: ship at that verdict-pass scope. DESIGN.md and design.json remain the incumbent system; this scoped variant is documented here. No external deployment or learning-outcome improvement is claimed.

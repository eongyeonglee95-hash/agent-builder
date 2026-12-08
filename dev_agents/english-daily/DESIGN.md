---
name: "One Page · English Journal"
description: "A typographic English journal on warm paper, with ruled reading and writing columns."
colors:
  ink: "#1d1b19"
  muted: "#4f4842"
  blue-hover: "#49413a"
  ground: "#faf8f4"
  paper: "#faf8f4"
  line: "#d7d0c7"
  wash: "#eee9e1"
  focus: "#913b32"
  accent: "#913b32"
  selection: "#e5d8ca"
  danger: "#9c342b"
  scrollbar: "#b7ada2"
  modal-backdrop: "rgb(29 27 25 / 35%)"
typography:
  display:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "54px"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  masthead:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "51px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  article-title:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.2
  question:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "29px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  reading:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "19px"
    fontWeight: 500
    lineHeight: 1.7
  answer:
    fontFamily: "'Lora', Georgia, serif"
    fontSize: "19px"
    fontWeight: 500
    lineHeight: 1.85
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.6
  button:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.6
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.6
rounded:
  square: "0px"
  control: "2px"
  primary-pill: "999px"
  hint-circle: "50%"
  dialog: "12px"
spacing:
  "8": "8px"
  "12": "12px"
  "14": "14px"
  "16": "16px"
  "18": "18px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
  "30": "30px"
  "32": "32px"
  "36": "36px"
  "40": "40px"
  "48": "48px"
  "64": "64px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.primary-pill}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.blue-hover}"
  button-primary-disabled:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.muted}"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  button-text-hover:
    backgroundColor: "{colors.wash}"
  hint-toggle:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.hint-circle}"
    padding: "10px"
    width: "44px"
  hint-toggle-expanded:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.accent}"
  hint-note:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    padding: "16px 0"
  add-question:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.button}"
    padding: "8px 0 8px 10px"
  answer-field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.answer}"
    rounded: "{rounded.square}"
    padding: "22px 0 16px"
    width: "100%"
  field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  navigation-link:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.square}"
    padding: "10px 0"
  navigation-link-active:
    textColor: "{colors.ink}"
  interest-choice:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "6px 8px"
  article-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "28px 0"
  disclosure:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    padding: "10px 0"
  correction:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "0 0 20px"
  login-column:
    textColor: "{colors.ink}"
    width: "min(360px,calc(100% - 40px))"
  account-panel:
    textColor: "{colors.ink}"
    padding: "12px 0 0"
  conflict-dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "28px"
    width: "min(720px,calc(100% - 32px))"
  conflict-comparison:
    textColor: "{colors.ink}"
  feedback-column:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    width: "100%"
---

# Design System: One Page · English Journal

## Overview

**Creative North Star: "The editorial journal"**

An editorial journal lets typography carry its character. Lora unifies the masthead, English headlines, reading, questions, and editable prose with a clear 700/600/500 weight hierarchy. Warm paper, near-black ink, fine rules, and medium-weight Korean system labels create a flat, composed reading surface.

The interface gives the article and the writer's own words the space. A single pill-shaped feedback action accompanies quiet saving and word-count status. A small hint icon sits beside each question; the additional-question text action appears after the current answer has text. Preferences and assessment evidence open only when needed. The paper continues behind reading, writing, library, and feedback rather than enclosing them in cards. Account login, history-only account management, and explicit conflict comparison reuse the same type, fields, and actions. These optional online-mode screens are implemented locally; external Supabase/Railway accounts are not connected and deployment is not complete.

This readability and control refinement records the current dist/index.html, dist/styles.css, dist/focus.css, dist/app.js, and dist/session.js within the existing editorial world. The user requested thicker, clearer type and fewer visible buttons. Its direction is research/surface-brief.md: seed:5db94361657879a6, assigned own candidate 5, type-foundry specimen discipline within a literary magazine brief, Operate/Read mode. No image comp or catalog-world pin is approved. research/editorial-design.md records the magazine references; this is an original typographic treatment, not a claim to use a publication's official fonts. One locally hosted variable font, dist/fonts/lora.ttf, ships with dist/fonts/Lora-OFL.txt and one preload. Its distribution source is https://github.com/google/fonts/tree/main/ofl/lora. Interface icons are authored SVG; no raster assets ship.

**Key Characteristics:**
- A continuous warm-paper canvas and near-black typography.
- Lora at 700 for display, 600 for questions, and 500 for reading and writing.
- Fine structural rules, square forms, and no ambient elevation.
- Core actions stay visible; supporting controls appear in context.

## Colors

The palette reads as warm paper and near-black ink, with a restrained oxblood accent. Frontmatter values are normative; semantic aliases retain the source names where used.

### Primary
- **Printing ink** (`ink`): content, masthead, strong rules, checkbox marks, and primary actions. The legacy `blue-hover` name means the softer brown-black primary hover state.
- **Oxblood** (`accent`, `focus`): reading metadata, selected article-save feedback, text caret, disclosure hover, and visible keyboard focus.

### Secondary
- **Error red** (`danger`): failure text and its accompanying rule; explanatory words remain present.

### Neutral
- **Warm paper** (`ground`, `paper`): one continuous background and reversed primary-button text.
- **Supporting ink** (`muted`): metadata, secondary actions, original correction text, and placeholders at full opacity.
- **Fine rule** (`line`): column divider, field baselines, article rows, and feedback separators.
- **Control wash** (`wash`): transient control hover and selected preference calibration, not a reading panel.
- **Text selection** (`selection`) and **scrollbar neutral** (`scrollbar`): native selection and scrollbar treatment.
- **Modal dim** (`modal-backdrop`): translucent printing ink behind a native conflict dialog, keeping the underlying writing visually subordinate.

Calculated token contrast on warm paper is approximately 16.19:1 for printing ink, 8.47:1 for supporting ink, and 6.88:1 for oxblood. Disabled controls keep full opacity and use native disabled state; disabled primary actions use supporting ink on the control wash.

**The State Has Words Rule.** Use readable labels and programmatic state for saving, errors, selection, and feedback; color supports the message.

## Typography

**Display, Reading, and Writing Font:** Lora, with Georgia and serif fallbacks.
**Interface Font:** the native system sans stack with Segoe UI and Korean system fallbacks.

Lora is locally hosted as a variable font with normal style, weights 400–700, and `font-display: swap`. Headlines and the masthead use 700, questions use 600, and English reading, writing, hints, and corrections use 500. The system interface base is 500 and primary buttons use 600. Reading retains automatic optical sizing. No font-antialiasing override is applied. The hierarchy is role-based rather than a mathematical scale.

- **Display:** `display` names the current article. It reduces to 46px below 1000px, 44px below 700px, and 39px below 359px; its desktop width is capped at 560px.
- **Masthead:** `masthead` is the centered brand. It reduces to 39px on mobile and 35px at the smallest breakpoint. The login masthead uses Lora 700 at 44px/1.1 with -0.025em tracking.
- **Article title:** `article-title` names library entries and becomes 30px on mobile. History titles use the same display family at 28px/1.3, reducing to 26px.
- **Question:** `question` names the writing prompt; it becomes 26px below 1000px and 27px on mobile. Recall prompts use 22px/1.5, and sentence hints use 18px/1.65.
- **Reading:** `reading` carries the passage. Below 1000px it becomes 18px, and mobile line height increases to 1.8. Paragraphs are separated by 20px. Article summaries use 17px/1.65, and vocabulary expressions use 16px.
- **Answer:** `answer` is the writing field and its placeholder. Revision text uses 19px/1.7. Original corrections use 19px/1.6; improved examples use 22px/1.6. Conflict comparisons use Lora 500 at 16px/1.7 with preserved whitespace and wrapping.
- **Body, button, label:** functional interface text follows these roles. Controls and explanations use 14px; supporting dates, status, source labels, and table text use 13px. The smallest mobile navigation also uses 13px. Functional Korean section headings use 29px, reducing to 25px on mobile. Feedback and conflict-side subheadings use 15px at 600. The login heading uses 22px; authentication/account messages and conflict context use 14px. Word counts and assessment tables use tabular numerals.

**The Weight Hierarchy Rule.** Use Lora at 700 for masthead and English titles, 600 for questions, and 500 for reading and writing. Use the system sans stack at 500 for Korean controls and explanations, with primary actions at 600.

## Layout

The header and main region share a 1240px outer maximum and 40px desktop side padding. The header uses a three-column grid: date, centered masthead, and library/history navigation. A dark horizontal rule begins the content, followed by 36px of space.

The reading and writing spread uses equal columns with a 64px gap and a fine vertical rule at the midpoint. Grid rows are `auto 1fr`, so the toggle row stays compact while the writing row receives the remaining height. The article occupies the left; the reversible reading toggle aligns to the top edge above the right writing area. The first question has a 330px minimum-height answer field. Optional following questions separate with 30px spacing and a fine rule, with 190px minimum-height fields. The writing footer has a top rule, quiet status, and the primary feedback action.

Closing the reading leaves a centered writing column capped at 720px and removes the central rule. Feedback and recall share that column width. Library and history are capped at 940px. Library rows stay flat; preferences use two text-field columns and a category/topic picker in a 1:2 ratio. History rows place date, title, and state in columns. Assessment tables maintain a 450px minimum width within a scrolling wrapper.

At 1000px and below, outer side padding becomes 28px and the column gap 48px. At 700px and below, side padding becomes 20px, the masthead aligns left beside navigation, and the date disappears from the header. The reading toggle comes first, then the article, then writing after a 32px gap and dark rule. The focused state removes that extra gap and rule. The first writing field becomes 270px high. Preferences and pickers stack, search spans the available width, and history dates occupy their own row. At 359px and below, side padding becomes 16px and navigation spacing tightens. The reviewed interface works at 320px.

The login column is capped at 360px with a 40px total viewport inset and a 12vh top margin. Startup status centers at a 20vh margin. The conflict dialog is capped at 720px with 32px total viewport inset, 28px internal padding, and an 85vh maximum height. The open dialog is a vertical flex container. Its heading, context, and action row do not shrink; the comparison region uses `min-height: 0` and scrolls as a single area within the remaining height. Its two columns have a 24px gap and stack at 500px and below. Individual text blocks have no nested scroll region. The history account disclosure begins with a fine rule, 24px vertical margins, and 12px top padding. Its actions wrap with a 12px gap.

The spacing tokens record recurring steps rather than imposing a uniform grid. Screens use natural content height. Browser printing uses A4 with 17mm vertical and 18mm horizontal margins, a 26pt Lora title at 700, and 12pt/1.75 Lora prose at 500. Controls, the reading article, feedback, authentication screens, account details, and conflict dialog disappear. Printed paragraphs may continue onto later pages; a fixed screen page height is not part of the system.

## Elevation & Depth

There are no ambient shadows or raised cards. The paper background continues through every major region. Dark section rules, lighter dividers, alignment, and whitespace express hierarchy. Some selected tabs use a 1px inset CSS shadow solely as an underline; this is a rule, not elevation. Toasts use a flat reversed-ink rectangle. A native modal comparison dialog layers warm paper over a 35% ink backdrop without an ambient shadow.

**The Continuous Paper Rule.** Separate content with space, alignment, and fine rules. Do not add raised cards, ambient shadows, or colored reading panels.

Additional questions enter over 220ms with `cubic-bezier(.16,1,.3,1)`, changing from 1px blur and 0.7 opacity to clear text at full opacity. There is no positional movement or decorative loop. Hint, add-question, and primary controls use 160ms color/background feedback with the same easing. The primary also transitions its border color and moves down 1px while pressed. Reduced-motion preference removes animations and transitions and uses immediate scrolling.

## Shapes

The editorial surface is square. Primary actions have a full pill silhouette (999px radius), and the 44px hint target is circular. The conflict dialog has 12px corners to distinguish the temporary modal boundary. Other conventional buttons and fields retain 2px corner softening; navigation, answer fields, rows, and structural rules use square edges. Borders and dividers are 1px. Authored SVG icons generally use 20px geometry, 1.5px strokes, and rounded ends and joins. The reading-toggle chevron is 15px, the additional-question icon 16px, and disclosure plus/minus marks 13px. The hint question-mark icon uses a 20px SVG with 1.6px strokes. Disclosure marks are authored SVG masks, not text glyphs.

## Components

### Buttons

The primary button uses ink on warm paper in reverse, with `button-primary` padding, a 46px minimum height, a pill silhouette, and a 12px icon gap. Hover uses `button-primary-hover`; mobile horizontal padding becomes 17px. The main writing action reads AI 피드백 and becomes 피드백 보기 when a saved assessment exists. It combines original preservation and assessment into one action.

Secondary controls use `button-text` with a 44px minimum height. The article toggle and add-question action remain text controls with authored icons; their hover changes ink without adding a box. Add-question also gains an underline with a 5px offset. The hint uses a 44px circular icon target with a Korean accessible name; its expanded state uses the existing wash and oxblood accent. Disabled controls use native state, full opacity, supporting ink, and a default cursor. Disabled primary actions use the control-wash background with supporting ink, keeping their labels readable. An enabled primary action moves down 1px while pressed.

Every keyboard-focusable control receives a 2px oxblood outline offset by 4px. The skip link becomes visible on focus. Icon-only decoration is hidden from assistive technology while controls retain descriptive text or accessible names.

### Choices

Interest options are plain native checkboxes with text and 44px minimum-height labels. They do not become filled chips. Preference calibration rows use a temporary wash and an inset underline when selected. Article saving uses an underlined oxblood selected label with `aria-pressed`.

### Cards / Containers

Major content is unboxed. Reading and writing share the background and use a central rule on desktop; library entries and history records use row dividers. The feedback column is flat and unpadded by an extra container. Do not convert these regions into card components. The sidecar represents the actual flat article row.

### Inputs / Fields

Ordinary inputs, selects, recall, and revision fields use a transparent background, 1px fine border, 2px corners, and 44px minimum height. Textareas resize vertically. The main writing field has only a bottom rule and no radius; focus darkens that rule while keeping the visible keyboard outline. English input uses Lora at 500 and an oxblood caret. Placeholder text uses supporting ink at full opacity.

### Navigation

The masthead links to today's writing. Library and history are the two adjacent navigation destinations. Active navigation uses dark text and an underline offset by 7px, with programmatic current/pressed state. Mobile preserves both destinations beside the compact masthead. Library filtering uses an inset underline rather than a filled segment. The date picker lives in history; preferences live in the library.

### Disclosures and Writing

Native details/summary controls provide reading summary and expressions, preferences, saved learning materials, recall, and assessment evidence. Each question instead places a 44px hint button beside its label in a two-column grid with an 8px gap. The button exposes `aria-expanded` and `aria-controls`; its inline note holds the Korean meaning and English starting sentence between fine top and bottom rules, with 16px vertical padding and a 12px top gap.

The default writing state exposes one English question and a large field. The add-question text action appears only below the last visible question when that answer contains non-whitespace text and fewer than four questions are visible. It aligns right and reveals one follow-up at a time; the same button is moved when questions render, preserving its action. Saved answers remain visible on restoration. The reading toggle is reversible and exposes `aria-expanded` and `aria-controls`.

Automatic saving and word count occupy a small footer status area. Routine quota text, duplicated completion/request controls, edit/preview tabs, and permanent export/print buttons are absent from writing. Emergency export appears with a browser-storage failure; browser printing remains available.

### Feedback and Revision

Feedback leads with a short summary, one strength, and at most two corrections. Originals use a single strike-through and supporting ink; improved sentences use larger Lora at 500 in normal ink. A smaller Korean reason follows, and a fine rule separates corrections. Assessment scores and cited evidence sit within an optional disclosure. A dark rule introduces a separate revision field and save action, preserving the visual distinction between original and revised work.


### Authentication

In online mode, the compact login screen has a Lora masthead, visible email and password labels, their matching native input types and autocomplete attributes, and one primary sign-in action. There is no public sign-up control. During initial session/configuration loading, the app header, private main content, and skip link stay hidden while a status message is visible. Local mode proceeds directly to the existing workspace when authentication is disabled.

Authentication failures use a Korean message in an alert region and retain readable full-opacity controls. Startup failure hides the login form and presents a Korean connection message with one retry button. Authenticated data is revealed only after session and initial loading complete; unavailable configuration is not presented as a successful login.

### Account and Saving

The account disclosure appears only within history for a verified account. It shows the email address, record export and sign-out text actions, and a status message. Online notebook saving uses server autosave with a browser cache keyed to the account; its state appears in the existing writing status area. This is an implemented account-mode interface, not a claim that production services or automated backups are operating.

Record export attempts to include server records and the current device notebook, including pending local changes. If the server is unavailable, the download contains the device drafts and the status explicitly reports that limited result. The writing screen's emergency text export and browser print behavior remain separate. Account actions reuse the existing field, text-button, and primary-button language rather than introducing a toolbar.

### Conflicting Changes

A native modal dialog identifies the affected date/topic, or recall context, before showing this device and server versions side by side. It compares current answers and revisions; original submission snapshots and hint-use details appear when they differ. Text preserves whitespace and wraps long content. One comparison region scrolls between the persistent heading/context and action row; individual text blocks do not scroll separately. The region is keyboard-focusable (`tabindex="0"`) and exposed as a region labeled 글 비교. On small screens the two versions stack.

The user explicitly chooses the server version through a text action or saves the device version through the primary action. Escape closes the dialog without selecting a version; saving remains blocked for the conflicting record, and the writing status retains a change-review action that can reopen it. Opening the native modal focuses its heading (`tabindex="-1"`) with `preventScroll`, then resets both dialog and comparison scroll positions to the top. The programmatically focused heading has no outline; the comparison region and actions retain the shared visible keyboard-focus outline. Dismissal must not be presented as a completed merge.

## Do's and Don'ts

### Do:
- **Do** let type hierarchy and fine rules carry the editorial character.
- **Do** use Lora at 500 for editable English as well as reading text.
- **Do** preserve visible keyboard focus, readable placeholders, and labeled error/status messages.
- **Do** keep article help, additional questions, and assessment evidence optional and clearly labeled.
- **Do** keep library preferences and history date controls in their relevant contexts.
- **Do** retain separate originals and revisions, emergency export, and natural-flow A4 browser printing.
- **Do** check the 320px viewport, focused writing, and reduced-motion state when extending the interface.

### Don't:
- **Don't** restore sage panels, rounded cards, ambient shadows, or Newsreader as the current system.
- **Don't** apply headline size or weight to long passages or small interface labels.
- **Don't** add routine preview/export chrome, duplicated finish/request controls, quota messaging, or repeated date controls to the writing surface.
- **Don't** use color alone to distinguish errors, saved state, or selected navigation.
- **Don't** copy magazine logos, imagery, or subscription controls into the writing task.

---
name: "One Page English · 하루 한 장"
description: "A sage reading panel beside a quiet white English writing space."
colors:
  ink: "#28362e"
  muted: "#5c685f"
  blue: "#49684f"
  blue-hover: "#304d38"
  ground: "#f4f4ef"
  rail: "#e6ede2"
  paper: "#fff"
  line: "#dce1d7"
  wash: "#edf2e9"
  green: "#3d6148"
  focus: "#91502d"
  nav-active: "#e6e9df"
  reading-rule: "#cdd7c8"
  reading-button-border: "#acbaa6"
  reading-button-hover: "#dbe6d5"
  selection: "#d5e3cc"
  danger: "#a3322d"
  error-wash: "#fff0ec"
typography:
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "32px"
    fontWeight: 400
    lineHeight: 1.2
  question:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "27px"
    fontWeight: 400
    lineHeight: 1.22
    letterSpacing: "-0.01em"
  reading-body:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  prose:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.8
  answer:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.85
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.6
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  square: "0px"
  hint: "6px"
  field: "7px"
  control: "8px"
  toast: "10px"
  spread-mobile: "12px"
  feedback: "14px"
  spread: "16px"
spacing:
  "4": "4px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
  "30": "30px"
  "40": "40px"
  "44": "44px"
  "54": "54px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.blue-hover}"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  button-text-hover:
    backgroundColor: "{colors.wash}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  button-outline-hover:
    backgroundColor: "{colors.reading-button-hover}"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
    width: "100%"
  answer-field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.answer}"
    rounded: "{rounded.square}"
    padding: "24px 0 12px"
    width: "100%"
  navigation-link:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "10px 17px"
  navigation-link-active:
    backgroundColor: "{colors.nav-active}"
    textColor: "{colors.ink}"
  choice-chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "6px 10px"
  study-spread:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.spread}"
  reading-panel:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.ink}"
    padding: "32px 38px 30px"
  writing-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "26px 40px 20px"
  feedback-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.feedback}"
    padding: "28px 42px 42px"
  hint:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.hint}"
    padding: "12px 14px"
---

# Design System: One Page English · 하루 한 장

## Overview

**Creative North Star: "The open notebook"**

A quiet open notebook pairs a sage reading surface with white writing space and forest ink. Newsreader carries English passages, questions, and finished prose; familiar system typography carries Korean instructions, navigation, and editable answers. Large English prompts and generous writing space make the next action clear.

The interface groups content through tone, alignment, and fine rules. Supporting translation, hints, preferences, and score details use disclosures; primary controls stay restrained and legible. Desktop reading and writing sit beside each other, while smaller screens follow a vertical reading-to-writing flow. Focused writing uses one white column.

This approved redesign refresh records the built dist/styles.css, dist/focus.css, dist/index.html, and rendered review artifacts. Its implementation direction is research/surface-brief.md: seed:a3be9bc3d20845c8, own candidate 5, gallery reading panel, Operate mode. The user authorized replacing the previous design; sage and Newsreader are implementation choices, and no image comp was approved. There is no catalog-world seed to preserve. Newsreader is self-hosted at dist/fonts/newsreader.ttf with dist/fonts/OFL.txt; the brand mark and interface icons are authored SVG, with no shipping raster assets.

**Key Characteristics:**
- Sage reading and white writing surfaces, with forest-colored controls.
- Newsreader English text paired with clear Korean interface typography.
- One visible starting question, optional follow-ups, and a focused writing state.
- Thin rules, broad whitespace, and a restrained ambient spread shadow.

## Colors

The palette combines forest ink, muted sage, warm off-white, and white paper. Frontmatter values are normative; legacy CSS names `blue` and `blue-hover` now denote the forest accent.

### Primary
- **Forest action** (`blue`): primary buttons, links, checkboxes, add-question control, and selected article feedback outlines.
- **Deep forest** (`blue-hover`): enabled primary-button hover.
- **Sage reading** (`rail`): the reading surface and selected discovery controls; `reading-button-hover` supplies the denser outline-button hover wash.

### Secondary
- **Revision green** (`green`): improved sentences and completion text.
- **Terracotta focus** (`focus`): visible keyboard outlines.
- **Error red** (`danger`) and **error paper** (`error-wash`): failures with explanatory text.

### Neutral
- **Writing ink** (`ink`) and **supporting ink** (`muted`): content and supporting labels, including placeholders. Supporting ink measures approximately 5.83:1 on white and 4.88:1 on sage in the reviewed build.
- **Warm workspace** (`ground`) and **white paper** (`paper`): page canvas and writing, feedback, and form surfaces.
- **Fine rule** (`line`), **reading rule** (`reading-rule`), and **reading control edge** (`reading-button-border`): separators and field/control boundaries.
- **Support wash** (`wash`), **navigation selection** (`nav-active`), and **text selection** (`selection`): hints, control hover, selected navigation, and selected text.

**The State Has Words Rule.** Pair completion, errors, saving, and selected choices with readable labels or programmatic state; color supports the message.

## Typography

**Display Font:** Newsreader, with Georgia and serif fallbacks.
**Body Font:** the native system sans stack with Segoe UI and Korean system fallbacks.

Newsreader is loaded locally at normal weight 400 with `font-display: swap`. Its warm, open letterforms define English reading and prompts. Korean text remains familiar and compact; editable English uses the sans stack for practical input. The hierarchy is role-based rather than a mathematical scale.

- **Display:** `display` names the reading. It becomes 31px at 701–900px and 33px at 700px and below. The compact brand uses Newsreader at 32px, reducing to 27px and then 24px.
- **Title:** `title` names collected prose. Article rows use 27px/1.3, history titles 25px/1.3, and recall prompts 23px/1.4.
- **Question:** `question` is the starting and follow-up prompt. It becomes 25px at 701–900px and returns to 27px on mobile. Korean meaning uses 13px/1.6.
- **Reading body:** `reading-body` is the desktop passage. Mobile uses 21px/1.6 with 0.005em tracking. Paragraph gaps are 14px on desktop and 18px on mobile.
- **Prose:** `prose` is the collected writing. Original correction text is 20px/1.5 and revised examples are 23px/1.5.
- **Answer:** `answer` is the writing field; mobile uses 17px. Its placeholder uses Newsreader at 20px/1.85.
- **Body, button, label:** functional interface text follows these tokens. Most supporting copy uses 12–14px, and source attribution uses 11px/1.6. Functional Korean section headings use 24–30px at medium weight.

**The Reading Roles Rule.** Use Newsreader for English reading, prompts, and collected prose; use the system sans stack for Korean interface text, controls, and editable answers.

## Layout

The header and main workspace are centered within a 1280px outer maximum. Desktop side padding is 40px; the header places the brand opposite three navigation choices, followed by a separate date row. The study spread uses adjacent columns at 0.87:1.13, aligned to equal height. The reading panel and writing panel use their component padding tokens. The writing area is a flex column with its footer after the content, and the spread has no fixed A4 height.

One question is initially visible. Follow-ups appear individually and separate with a fine rule and 28px spacing; saved answers reveal the necessary questions. The first writing field has a 230px minimum height, and later fields use 160px. Above 1500px the first field grows to 270px. Closing the reading creates a centered single-column spread capped at 820px, with 30px 54px writing padding. The return-to-reading control remains available.

At 900px and below the outer side padding becomes 24px, panel insets narrow, and action spacing compresses. At 700px and below the spread becomes one column: sage reading first, then white writing. Main side padding is 16px and panel side padding is 25px. The outline reading action spans the column; date controls compact, and the redundant today shortcut and history count disappear. At 359px and below panel side padding becomes 20px, the brand icon disappears, and the finish action wraps to full width. The app remains usable at 320px.

Discovery is capped at 900px and history at 920px. Preference text fields use two columns, and category/topic pickers use a 1:2 ratio; both stack at the mobile breakpoint. Article actions wrap. Feedback is a separate white panel capped at 790px. History rows change from date/title/state columns to a date line above title/state. Assessment tables keep a 450px minimum inside a horizontal scrolling region.

The recurring spacing steps in frontmatter describe the build, not a forced uniform grid. Component-specific reading and writing insets remain intentional. Printing uses A4 with 17mm vertical and 18mm horizontal margins, a 26pt Newsreader title, and 12pt/1.8 prose. Navigation, reading, editing controls, and feedback are hidden. Printed prose flows onto additional pages when needed.

## Elevation & Depth

The sage/white split and thin separators provide most structure. Only the study spread and transient toast have ambient shadows; their exact values are in the sidecar. The feedback panel is white and flat, and article lists, correction rows, and fields remain unraised.

**The Quiet Depth Rule.** Reserve ambient shadows for the reading/writing spread and floating status feedback. Use surface tone and fine rules for other grouping.

New questions enter with a 180ms ease-out animation, moving from 4px below and 0.6 opacity to their resting state. There are no general hover transitions or decorative loops. Reduced-motion preference removes animations and restores immediate scrolling. Disclosure changes use native details/summary behavior.

## Shapes

The overall spread has broad 16px corners, reducing to 12px on mobile. Feedback uses 14px; controls use 8px; conventional fields and interest choices use 7px; hints use 6px. Writing fields and the underlined view switch are square. These are role-specific shapes, not a universal rounded card.

Fields and separators use 1px rules. Authored outline SVG icons use rounded ends and joins, generally 20px with 1.6 stroke width. The brand is an outlined sheet with a folded corner. Plus/minus disclosure indicators are authored SVG masks; reading and hint disclosures use inline SVG chevrons. No icon-font or text-glyph dependency is required.

## Components

### Buttons

Restrained forest actions support clear next steps. Primary buttons use `button-primary`, a 46px minimum height, 14px labels, and a 14px icon gap. Enabled hover uses `button-primary-hover`; the 900px breakpoint reduces horizontal padding to 14px. Disabled controls retain their styling at 0.45 opacity and use the native disabled state.

Text controls use `button-text`, a 44px minimum height, and a support-wash hover. The reading action is an outline variation with a reading-control border, 44px minimum height, and denser sage hover. Base icon buttons are 44px wide; date arrows narrow to 36px and then 28px while retaining 44px height. No pressed transform is implemented.

All keyboard-focusable controls use a 2px terracotta outline with 4px offset. The skip link reveals itself on focus. Icons supplement accessible names; they do not replace them.

### Chips

Interest choices are native checkboxes inside white, gently rounded labels with at least 44px height. Article feedback buttons use `aria-pressed`; selection adds a sage fill, green text, and a 1px inset forest outline. Completion in history is plain labeled green text, not the old filled badge.

### Cards / Containers

The study spread is the signature container: sage reading beside white writing with a shared rounded outer silhouette. Its single-column focus state preserves the white writing surface. Feedback uses a flat white rounded panel, while history and discovery use full-width rows and dividers. Hint text uses a compact support-wash inset. These containers remain visually distinct.

### Inputs / Fields

Conventional inputs, selects, recall, and revision fields are white with a fine border, 7px corners, and 44px minimum height. Textareas grow vertically. The writing field uses only a bottom rule, transparent fill, square corners, and generous vertical padding. Its full focus outline remains visible. Placeholders use supporting ink at full opacity. Errors use readable messages and the error palette.

### Navigation

The header uses compact text navigation with a soft selected background, dark selected text, and `aria-pressed` or active-link state. Mobile keeps the navigation visible beside the smaller brand. Within writing, the view switch uses a fine inset underline to identify the selected view rather than a filled segmented container. Today, discovery, and feedback show separate content stages.

### Disclosures and Writing

Optional translation, expressions, hints, preferences, and assessment detail use native disclosures with clear labels. The single-question starting state provides the large English prompt, optional Korean meaning, writing field, and collapsed first-sentence hint. The add-question action reveals one follow-up at a time; existing multi-answer drafts remain recoverable. Automatic saving has a visible status region.

### Feedback and Revision

Feedback leads with a short summary, a strength, and at most two corrections. A correction uses struck-through supporting ink for the original, larger green Newsreader text for the improved example, and a small explanatory line. Scores and evidence remain available through disclosures. A separate revision field follows a divider and has its own save control and status, preserving the original's distinct role. Optional recall follows the same simple field and disclosure language.

## Do's and Don'ts

### Do:
- **Do** preserve the sage/white distinction and readable forest ink when adding learning surfaces.
- **Do** retain the clear role split between Newsreader English content and system interface text.
- **Do** let content grow naturally on screen and reserve A4 sizing for print.
- **Do** keep optional support and assessment detail in labeled disclosures with visible keyboard focus.
- **Do** preserve separate original and revision areas, source links, and descriptive action labels.
- **Do** check the 320px layout, focused writing, and reduced-motion behavior when extending the interface.

### Don't:
- **Don't** restore the superseded blue sidebar or fixed-height four-question A4 screen as the current design authority.
- **Don't** use color alone for errors, completion, or selected state.
- **Don't** add decorative card shadows to article lists, ordinary fields, or correction rows.
- **Don't** replace authored SVG controls with text glyph icons or add external raster assets without documenting their provenance.
- **Don't** treat the suggested writing length, feedback thresholds, or scores as visual design tokens.

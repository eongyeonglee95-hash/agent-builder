---
name: "One Page · English Journal"
description: "A typographic English journal on warm paper, with ruled reading and writing columns."
colors:
  ink: "#282421"
  muted: "#6b625b"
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
typography:
  display:
    fontFamily: "'Bodoni Moda', Georgia, serif"
    fontSize: "54px"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  masthead:
    fontFamily: "'Bodoni Moda', Georgia, serif"
    fontSize: "51px"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  article-title:
    fontFamily: "'Bodoni Moda', Georgia, serif"
    fontSize: "34px"
    fontWeight: 500
    lineHeight: 1.2
  question:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "29px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  reading:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.7
  answer:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "19px"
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
  control: "2px"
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
  feedback-column:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    width: "100%"
---

# Design System: One Page · English Journal

## Overview

**Creative North Star: "The editorial journal"**

An editorial journal lets typography carry its character. A Bodoni Moda masthead and English headlines sit above Source Serif 4 reading, questions, and editable prose. Warm paper, near-black ink, fine rules, and small Korean system labels create a flat, composed reading surface.

The interface gives the article and the writer's own words the space. A single feedback action accompanies quiet saving and word-count status; optional help, additional questions, preferences, and assessment evidence open only when needed. The paper continues behind reading, writing, library, and feedback rather than enclosing them in cards.

This authorized replacement records the built dist/index.html, dist/styles.css, dist/focus.css, and dist/app.js, checked against the editorial review captures. Its direction is research/surface-brief.md: seed:5db94361657879a6, assigned own candidate 5, type-foundry specimen discipline within a literary magazine brief, Operate/Read mode. No image comp or catalog-world pin is approved. research/editorial-design.md records the magazine references; this is an original typographic treatment, not a claim to use a publication's official fonts. Local dist/fonts/bodoni-moda.ttf and source-serif-4.ttf ship with Bodoni-Moda-OFL.txt and Source-Serif-4-OFL.txt. Interface icons are authored SVG; no raster assets ship.

**Key Characteristics:**
- A continuous warm-paper canvas and near-black typography.
- Bodoni Moda for display, Source Serif 4 for reading and writing.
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

Reviewed contrast on warm paper is approximately 14.51:1 for printing ink, 5.62:1 for supporting ink, and 6.88:1 for oxblood. Disabled controls use lower opacity and native disabled state.

**The State Has Words Rule.** Use readable labels and programmatic state for saving, errors, selection, and feedback; color supports the message.

## Typography

**Display Font:** Bodoni Moda, with Georgia and serif fallbacks.
**Reading and Writing Font:** Source Serif 4, with Georgia and serif fallbacks.
**Interface Font:** the native system sans stack with Segoe UI and Korean system fallbacks.

Both serif families are locally hosted variable fonts with normal style and `font-display: swap`. Bodoni Moda exposes weights 400–900; Source Serif 4 exposes 200–900. The shipped display weight is 500, and the main reading/writing weight is 400. Reading enables optical sizing. The hierarchy is role-based rather than a mathematical scale.

- **Display:** `display` names the current article. It reduces to 46px below 1000px, 44px below 700px, and 39px below 359px; its desktop width is capped at 560px.
- **Masthead:** `masthead` is the centered brand. It reduces to 39px on mobile and 35px at the smallest breakpoint.
- **Article title:** `article-title` names library entries and becomes 30px on mobile. History titles use the same display family at 28px/1.3, reducing to 26px.
- **Question:** `question` names the writing prompt; it becomes 26px below 1000px and 27px on mobile. Recall prompts use 22px/1.5, and sentence hints use 18px/1.65.
- **Reading:** `reading` carries the passage. Below 1000px it becomes 18px, and mobile line height increases to 1.8. Paragraphs are separated by 20px. Article summaries use 17px/1.65, and vocabulary expressions use 16px.
- **Answer:** `answer` is the writing field and its placeholder. Revision text uses 19px/1.7. Original corrections use 19px/1.6; improved examples use 22px/1.6.
- **Body, button, label:** functional interface text follows these roles. Controls and explanations commonly use 13–14px; supporting dates, status, and source labels use 12px. Functional Korean section headings use 29px, reducing to 25px on mobile. Word counts and assessment tables use tabular numerals.

**The Three Type Roles Rule.** Use Bodoni Moda for masthead and English titles, Source Serif 4 for English reading and writing, and the system sans stack for Korean controls and explanations.

## Layout

The header and main region share a 1240px outer maximum and 40px desktop side padding. The header uses a three-column grid: date, centered masthead, and library/history navigation. A dark horizontal rule begins the content, followed by 36px of space.

The reading and writing spread uses equal columns with a 64px gap and a fine vertical rule at the midpoint. The article occupies the left; the reversible reading toggle sits above the right writing area. The first question has a 330px minimum-height answer field. Optional following questions separate with 30px spacing and a fine rule, with 190px minimum-height fields. The writing footer has a top rule, quiet status, and the primary feedback action.

Closing the reading leaves a centered writing column capped at 720px and removes the central rule. Feedback and recall share that column width. Library and history are capped at 940px. Library rows stay flat; preferences use two text-field columns and a category/topic picker in a 1:2 ratio. History rows place date, title, and state in columns. Assessment tables maintain a 450px minimum width within a scrolling wrapper.

At 1000px and below, outer side padding becomes 28px and the column gap 48px. At 700px and below, side padding becomes 20px, the masthead aligns left beside navigation, and the date disappears from the header. The reading toggle comes first, then the article, then writing after a 32px gap and dark rule. The focused state removes that extra gap and rule. The first writing field becomes 270px high. Preferences and pickers stack, search spans the available width, and history dates occupy their own row. At 359px and below, side padding becomes 16px and navigation spacing tightens. The reviewed interface works at 320px.

The spacing tokens record recurring steps rather than imposing a uniform grid. Screens use natural content height. Browser printing uses A4 with 17mm vertical and 18mm horizontal margins, a 26pt Bodoni Moda title, and 12pt/1.75 Source Serif 4 prose. Controls, the reading article, and feedback disappear. Printed paragraphs may continue onto later pages; a fixed screen page height is not part of the system.

## Elevation & Depth

There are no ambient shadows or raised cards. The paper background continues through every major region. Dark section rules, lighter dividers, alignment, and whitespace express hierarchy. Some selected tabs use a 1px inset CSS shadow solely as an underline; this is a rule, not elevation. Toasts use a flat reversed-ink rectangle.

**The Continuous Paper Rule.** Separate content with space, alignment, and fine rules. Do not add raised cards, ambient shadows, or colored reading panels.

Additional questions enter over 220ms with `cubic-bezier(.16,1,.3,1)`, changing from 1px blur and 0.7 opacity to clear text at full opacity. There is no positional movement or decorative loop. Reduced-motion preference removes animation and uses immediate scrolling. Ordinary hover changes have no transition delay.

## Shapes

The editorial surface is square. Conventional buttons and fields use only 2px corner softening; navigation, answer fields, rows, and structural rules use square edges. Borders and dividers are 1px. Authored SVG icons generally use 20px geometry, 1.5px strokes, and rounded ends and joins. The reading-toggle chevron is 15px, the additional-question icon 16px, and disclosure plus/minus marks 13px. Disclosure marks are authored SVG masks, not text glyphs.

## Components

### Buttons

The primary button uses ink on warm paper in reverse, with `button-primary` padding, a 46px minimum height, and a 16px icon gap. Hover uses `button-primary-hover`; mobile horizontal padding becomes 17px. The main writing action reads AI 피드백 and becomes 피드백 보기 when a saved assessment exists. It combines original preservation and assessment into one action.

Secondary controls use `button-text` with a 44px minimum height. The article toggle and add-question action remain text controls with authored icons; their hover changes ink without adding a box. Disabled controls use native state, 0.4 opacity, and a default cursor. No pressed transform is implemented.

Every keyboard-focusable control receives a 2px oxblood outline offset by 4px. The skip link becomes visible on focus. Icon-only decoration is hidden from assistive technology while controls retain descriptive text or accessible names.

### Choices

Interest options are plain native checkboxes with text and 44px minimum-height labels. They do not become filled chips. Preference calibration rows use a temporary wash and an inset underline when selected. Article saving uses an underlined oxblood selected label with `aria-pressed`.

### Cards / Containers

Major content is unboxed. Reading and writing share the background and use a central rule on desktop; library entries and history records use row dividers. The feedback column is flat and unpadded by an extra container. Do not convert these regions into card components. The sidecar represents the actual flat article row.

### Inputs / Fields

Ordinary inputs, selects, recall, and revision fields use a transparent background, 1px fine border, 2px corners, and 44px minimum height. Textareas resize vertically. The main writing field has only a bottom rule and no radius; focus darkens that rule while keeping the visible keyboard outline. English input uses Source Serif 4 and an oxblood caret. Placeholder text uses supporting ink at full opacity.

### Navigation

The masthead links to today's writing. Library and history are the two adjacent navigation destinations. Active navigation uses dark text and an underline offset by 7px, with programmatic current/pressed state. Mobile preserves both destinations beside the compact masthead. Library filtering uses an inset underline rather than a filled segment. The date picker lives in history; preferences live in the library.

### Disclosures and Writing

Native details/summary controls provide reading summary and expressions, question meaning and hints, preferences, saved learning materials, recall, and assessment evidence. The default writing state exposes one English question and a large field. Follow-ups reveal individually; saved answers remain visible on restoration. The reading toggle is reversible and exposes `aria-expanded` and `aria-controls`.

Automatic saving and word count occupy a small footer status area. Routine quota text, duplicated completion/request controls, edit/preview tabs, and permanent export/print buttons are absent. Emergency export appears with a browser-storage failure; browser printing remains available.

### Feedback and Revision

Feedback leads with a short summary, one strength, and at most two corrections. Originals use a single strike-through and supporting ink; improved sentences use larger Source Serif 4 in normal ink. A smaller Korean reason follows, and a fine rule separates corrections. Assessment scores and cited evidence sit within an optional disclosure. A dark rule introduces a separate revision field and save action, preserving the visual distinction between original and revised work.

## Do's and Don'ts

### Do:
- **Do** let type hierarchy and fine rules carry the editorial character.
- **Do** use Source Serif 4 for editable English as well as reading text.
- **Do** preserve visible keyboard focus, readable placeholders, and labeled error/status messages.
- **Do** keep article help, additional questions, and assessment evidence optional and clearly labeled.
- **Do** keep library preferences and history date controls in their relevant contexts.
- **Do** retain separate originals and revisions, emergency export, and natural-flow A4 browser printing.
- **Do** check the 320px viewport, focused writing, and reduced-motion state when extending the interface.

### Don't:
- **Don't** restore sage panels, rounded cards, ambient shadows, or Newsreader as the current system.
- **Don't** use display lettering for long passages or small interface labels.
- **Don't** add routine preview/export chrome, duplicated finish/request controls, quota messaging, or repeated date controls to the writing surface.
- **Don't** use color alone to distinguish errors, saved state, or selected navigation.
- **Don't** copy magazine logos, imagery, or subscription controls into the writing task.

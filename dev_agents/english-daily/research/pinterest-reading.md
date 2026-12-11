# Reading imagery · 2026-12-10

Mode: Operate with Read content. Scoped refinement of the existing white/Pretendard notebook app, following the user's request for Pinterest-like images. This is not a return to the superseded paper/serif design. The user already chose image browsing below the writing area and notebook navigation; those decisions remain.

## Direction contract

- First viewport: existing navigation, compact library heading and filters, then image-led reading cards. Photography and illustration vary by story. Category and source remain visible as quiet text; the Korean hook leads the English original title.
- Composition: up to 12 recommendations, four columns on a wide desktop, three at intermediate widths, two on phones. Preserve the original first three recommendations; expand with other categories and publishers before repeats. Excluded, disliked and unavailable stories remain filtered.
- Interaction: a semantic title button stretches over the cover and Korean hook. Source links and bookmarks sit above that target. Keyboard users reach one reading button per card, then source and bookmark. Focus outlines the card. Opening a story retains the established reading/writing workflow.
- Motion: preserve existing restrained image fade and reduced-motion handling. No new page transitions or decorative animation.
- Failure: unavailable covers become compact category-colored text cards, not tall empty image wells. A failed cover must never block opening or saving a story. The writing strip retains its square rhythm and shows the category when art is unavailable.

## Assets and generation

Three hand-directed covers are bundled under `dist/images/editorial/`, keyed to the exact article IDs in `dist/editorial-covers.mjs`. They are never used as generic images for unrelated articles. The covers are available in local and cloud modes without an image-generation request.

| Asset | Story subject | Treatment |
| --- | --- | --- |
| drama-red-tv.jpg | December drama popularity rankings | Red television still life, clean sun and selective color |
| cinema-curtain-cat.jpg | Director interview mentioning a cat and performance | Close cinematic cat portrait, burgundy curtain and blue floor |
| science-blue-observatory.jpg | Telescope observation of Europa Clipper | Cobalt gouache illustration with a tiny observatory |

These are conceptual AI covers, not photographs supplied by the named publishers and not evidence of the reported events. Their exact built-in image_gen prompts are recorded in `provenance.json` and embedded in the JPEG comments. Generated originals remain outside the project; the selected, resized JPEGs are committed.

Future local thumbnails use two subject-appropriate directions per category. The prompt asks for a concrete story-specific subject, a clear small-card focal point, selective color and tactile detail. It explicitly separates conceptual art from evidence and avoids generic fog, sepia, prop clutter, text and identifiable people. Existing cached thumbnails are retained; changing this prompt does not regenerate them or incur bulk API charges. Model, quality, concurrency and daily budget stay unchanged.

## Runtime limits

Other cloud thumbnails still need a storage implementation; the three bundled covers do not provide cloud generation. Korean hooks remain unavailable for new cloud stories until the schema supports them. No external deployment was performed as part of this refinement.

## Verification

The editorial browser check covers bundled-image reuse without generation, missing-image fallbacks, non-overlapping masonry at 320/390/768/1024/1200/1440px, pointer targets, keyboard activation, source links, saving and an empty saved collection. Existing writing, learning, account and discovery checks use mocked APIs. Read-only screenshots of local content block POST requests, so they do not generate new thumbnails or hooks.

Finish review: the independent reviewer scored the observatory square crop and writing-strip alignment resolved and returned `ship` for those two fixes. The observatory uses a bottom focal position; strip cards align at the top. The single detector warning concerns the existing hidden reading image whose src is assigned on use. Historical design.json drift was not migrated.

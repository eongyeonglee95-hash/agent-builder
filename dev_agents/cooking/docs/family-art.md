# 우리 가족 일러스트 · B-65

## 앱에 적용한 캐릭터 9종 · 2026년 12월 19일

선택한 긴 생머리 시안을 그대로 쓰고 같은 원본을 내장 image_gen에 참조 그림으로 넣어 나이별 그림 세 장을 만들었다. 모두 가상의 인물이다. 실제 가족 정보와 사진을 사용하지 않았다.

| 그림 | 구성 |
|---|---|
| [기본](../mobile/assets/family/clean.webp) | 4열 2행. 긴 생머리, 동그란 안경, 곱슬머리, 양갈래, 할머니, 할아버지, 단발, 올림머리 순서 |
| [어린이와 청소년](../mobile/assets/family/youth.webp) | 4열 4행. 위 두 줄은 0~12세, 아래 두 줄은 13~19세 |
| [중년과 노년](../mobile/assets/family/later.webp) | 4열 4행. 위 두 줄은 45~64세, 아래 두 줄은 65~100세 |
| [성인과 야구 모자](../mobile/assets/family/more.webp) | 3열 3행. 처음 네 칸은 기본의 3~6번 인물을 20~44세로 그린 모습. 나머지 다섯 칸은 야구 모자의 나이별 모습 |

기본 그림의 생성 문구는 아래 12월 18일 기록에 있다. `mobile/family.js`의 `portraitCell`이 나이와 캐릭터에 맞는 칸을 고른다. 기존 단발과 야구 모자를 포함해 예전 선택값을 보존한다. 식탁은 [1인용 밥그릇과 수저](../mobile/assets/family/setting.svg)를 인원수대로 배치한다.

<details><summary>youth.webp 생성 문구</summary>

Edit the approved family character sheet into a production age-variation sprite sheet for this Korean app. Every character must be in precisely the same clean minimal contemporary Korean family brand style as reference. Keep their gestures, poses, identities, shirt designs, wardrobe hues, and signature hairstyles. Same smooth matte fills, small understated almond eyes with open dark irises, pleasing gentle smiles, simple eyebrows, thin warm graphite ink contour, no sketch grain or texture, no flyaways, no wind or extra accessories. Natural and graceful, not anime or exaggerated. Fully clothed. No other elements. Crucial change: output a SQUARE PNG, not the reference rectangle, on TRANSPARENT background. An absolutely accurate grid of FOUR EQUAL COLUMNS and FOUR EQUAL ROWS. Exactly SIXTEEN separate individual illustrated head and shoulder busts. Each of the 16 portraits fits its own invisible square with clear slim gutters and shoulders cut horizontally at the bottom edge of own square. Centers x 12.5%,37.5%,62.5%,87.5%; y 12.5%,37.5%,62.5%,87.5%. Make all heads including hair comfortably within the respective cell, head taking 66% of each cell height. Keep all four rows equally spaced, portraits never touching, no cell dividers, no frames around them, no shadows, no text, no objects.
The same EIGHT identities from the reference in the exact order, repeated twice. Row 1 and row 3 left to right: 1 female with long straight espresso hair down past shoulders, no bangs, navy-white striped shirt, 2 male with side-part and thin round glasses in jade collared shirt, 3 male with tidy short curly hair, smiling broadly, yellow shirt and blue denim overalls, 4 female with two little high twin buns, pink crewneck. Row 2 and row 4 left to right: 5 female with softly waving short bob and plum cardigan; 6 male with neatly combed side-part, thin glasses and blue cardigan; 7 same female as #1 but chin-length smooth bob cut tucked in, in striped boatneck; 8 same female as #1 but neat high bun with NO stray hair, striped shirt.
The TOP TWO ROWS must be the childhood versions of ALL eight people. All are 7-year-old Korean children, round cheeks, compact shoulders, shorter necks, youthful faces. All have dark hair including the two who are grandparents in the reference. The BOTTOM TWO ROWS must be adolescent versions of ALL eight people, clearly 16 year old Korean high school students with youthful teenage faces, longer jaws and slightly broader shoulders than above. Everyone in all rows has rich dark hair. Preserve recognizable family features. TOP HALF age 7; LOWER HALF age 16. Exactly 4 x 4 square grid.

</details>

<details><summary>later.webp 생성 문구</summary>

Edit the approved family character sheet into a production age-variation sprite sheet for this Korean app. Every character must be in precisely the same clean minimal contemporary Korean family brand style as reference. Keep their gestures, poses, identities, shirt designs, wardrobe hues, and signature hairstyles. Same smooth matte fills, small understated almond eyes with open dark irises, pleasing gentle smiles, simple eyebrows, thin warm graphite ink contour, no sketch grain or texture, no flyaways, no wind or extra accessories. Natural and graceful, not anime or exaggerated. Fully clothed. No other elements. Crucial change: output a SQUARE PNG, not the reference rectangle, on TRANSPARENT background. An absolutely accurate grid of FOUR EQUAL COLUMNS and FOUR EQUAL ROWS. Exactly SIXTEEN separate individual illustrated head and shoulder busts. Each of the 16 portraits fits its own invisible square with clear slim gutters and shoulders cut horizontally at the bottom edge of own square. Centers x 12.5%,37.5%,62.5%,87.5%; y 12.5%,37.5%,62.5%,87.5%. Make all heads including hair comfortably within the respective cell, head taking 66% of each cell height. Keep all four rows equally spaced, portraits never touching, no cell dividers, no frames around them, no shadows, no text, no objects.
The same EIGHT identities from the reference in the exact order, repeated twice. Row 1 and row 3 left to right: 1 female with long straight espresso hair down past shoulders, no bangs, navy-white striped shirt, 2 male with side-part and thin round glasses in jade collared shirt, 3 male with tidy short curly hair, smiling broadly, yellow shirt and blue denim overalls, 4 female with two little high twin buns, pink crewneck. Row 2 and row 4 left to right: 5 female with softly waving short bob and plum cardigan; 6 male with neatly combed side-part, thin glasses and blue cardigan; 7 same female as #1 but chin-length smooth bob cut tucked in, in striped boatneck; 8 same female as #1 but neat high bun with NO stray hair, striped shirt.
The TOP TWO ROWS are the middle-aged versions of ALL eight people, each clearly 54 years old, mature adult features, subtle smile lines, faint crow’s feet, and tiny streaks of gray at temples mixed into mostly dark hair; everyone is now age 54, even those portrayed as children in the reference. The BOTTOM TWO ROWS must be the elderly versions of ALL eight people, all 75-year-old Korean seniors, good posture, warm and dignified with elegant silver-gray or white hair, fine delicate lines around eyes, subtle folds around mouths. Even the two-bun and curly styles become silver-haired, no children. TOP HALF age 54; LOWER HALF age 75. Exactly 4 x 4 square grid.

</details>

<details><summary>more.webp 생성 문구</summary>

From this sheet create a production asset for the same Korean family app. Follow the same clean, minimalist contemporary Korean illustrated avatar style with gentle expressions, almond eyes with natural pupils, thin tapered warm graphite lines and crisp smooth matte color fills. No brush textures, no stray hairs, no wind, no exaggeration or anime. SQUARE PNG, TRANSPARENT background, now an absolutely accurate THREE EQUAL COLUMNS x THREE EQUAL ROWS contact sheet, exactly NINE separate head-and-shoulders portraits in nine invisible SQUARE cells, centers x 16.67%, 50%, 83.33%; y 16.67%, 50%, 83.33%. Every portrait is alone in a square, all hair and hats entirely within the square, level horizontal cut at bottom of each square under shoulders, head height including hat 66% of square. Even spacing, every cell same scale, narrow transparent margin on sides. No overlapping, no background, no borders, no visible dividers, no text, no logos.
IMPORTANT exact order:
TOP ROW 1) adult 35-year-old version of the reference's curly haired boy, a mature smiling Korean man, neat dark curls, yellow top with denim straps; 2) 35-year-old grown up version of the twin buns girl, now a grown Korean woman with tidy twin buns and soft pink top; 3) younger 35-year old version of the grandmother, a Korean woman with a short, wavy DARK espresso bob and plum cardigan.
MIDDLE ROW 4) younger 35 year old version of the reference grandfather, Korean man with neatly combed side-part DARK hair, thin round glasses and navy cardigan; 5) a new 7 year old smiling Korean boy in a plain navy blue baseball cap with visible bill and green sage crewneck, dark hair. 6) same boy now a 16 year old teenager with the SAME plain navy baseball cap and green shirt.
BOTTOM ROW 7) same male in navy baseball cap and green crewneck, now a 35-year-old adult. 8) same man in navy baseball cap and green crewneck, now 54 with slight gray at his temples and smile lines. 9) same man in navy baseball cap and green crewneck, now 75 with silver hair, soft wrinkles, a warm senior smile. The five cap portraits are one consistent male identity aging gently with no glasses. Caps always fit inside own cell. 3x3 exactly.

</details>

## 긴 생머리와 단정한 가족 캐릭터 · 2026년 12월 18일

[새 시안](http://127.0.0.1:4299/family/damchae/) · [그림 여덟 개](../prototypes/family/damchae/straight.webp) · [C 목록](../reviews/B-65/2026-12-18-clean/list-straight.png) · [D 식탁](../reviews/B-65/2026-12-18-clean/table-straight.png)

머리카락이 날리고 동양화 느낌이 강하다는 의견에 따라 [펜과 수채](../prototypes/family/portraits/ink.webp)의 앞 여섯 인물과 구도를 참고해 내장 image_gen으로 다시 그렸다. 원본은 1774×887, 시안은 투명 배경 1280×640 WebP다. 첫 칸은 앞머리와 안경 없이 긴 생머리를 차분하게 내린 모습이다. 마지막 두 칸은 같은 인물의 단발과 올림머리다.

**기본 문구**

> 정면을 향한 얼굴과 어깨를 정사각형 안에 담아 주세요. 머리카락은 바람에 날리거나 밖으로 뻗치지 않게 차분히 정돈해 주세요. 눈매와 머리 윤곽에만 먹선의 얇은 끝을 살리고, 피부와 옷은 붓 자국 없이 맑은 색으로 채워 주세요. 작은 원에서도 표정이 읽히도록 눈과 입은 간결하게 그려 주세요. 배경은 투명하게 두세요.

<details><summary>여덟 개를 함께 그릴 때 사용한 문구</summary>

Redesign these family portraits into clean, polished contemporary Korean app CHARACTERS by an expert brand illustrator. Reference image is only for casting and the 4x2 positioning of the first six people. Use a refined MODERN minimalist character design, softly graphic flat shapes and very precise line art, like a premium Korean stationery brand. Make them less detailed and clearly more stylized than the reference, yet mature, graceful and human. All 8 should feel made using one consistent set of restrained drawing tools. Thin delicate warm graphite contours, smoothly filled warm pale peach skin, one quiet pale shadow beneath the chin, a touch of muted lip color, neatly shaped brows and small gently expressive almond eyes with natural gazes and visible dark irises. Quiet everyday smiles. Feature design reduced to a few clear pen marks. A very subtle Korean ink influence ONLY in the finely tapered eyelid and hair contour. 95 percent clean contemporary character design. No painterly effects at all. Clean, silky, perfectly smooth massed hair silhouettes; each mass has a single understated tonal highlight only. ZERO wind, ZERO flyaway hairs, no stray strands, NO scratchy strokes, no fuzzy edges, no dots on cheeks, no blush circles, no grain, no printed texture, no brush textures, no calligraphic swirls, no vintage effects. No cartoon exaggeration, eye sparkles, identical closed smiling eyes, chibi, photorealism or 3D. The taste is serene, contemporary, clear and uncluttered. Tasteful matte muted indigo, cool jade, lotus pink, plum and denim. No extra decoration or backgrounds.
One 2:1 wide transparent character sheet. Exactly FOUR EQUAL COLUMNS by TWO EQUAL ROWS of square cells. 8 individual frontal head and shoulder portraits with relaxed level shoulders. Eyes at 43% cell height, head to chin around 67%. Face centers aligned at 12.5, 37.5, 62.5 and 87.5 percent of sheet width. Tops of all heads and hair fit within own square. Each has an individual precisely level bottom edge, at bottom of own cell, with slim gutters between neighbors. Transparent around every person, no grid, no letters, no frames, no objects, no symbols or background.
TOP LEFT is the hero portrait: A 37-year-old Korean woman, elegant tiny smile, small almond eyes gently OPEN looking towards us, straight posture and LONG STRAIGHT dark espresso hair, precise near-center part, clear bare forehead, hair falling perfectly vertically down each side, resting flat against her neck and over the shoulders all the way down to the lower crop. Neatly brushed glossy hair, NO bangs, NO glasses, NO accessories, absolutely NO breeze or stray hair. Ends NEVER splay to sides. Her simple white boat neck shirt with three navy horizontal stripes is visible at center.
Top second: 44-year-old Korean man, smooth styled short hair, fine round glasses, jade green shirt, gentle smile. Top third: happy laughing 10 year old boy with tidy soft compact curls, yellow shirt, denim overalls. Top fourth: 7 year old little girl with two neat hair buns and dusty pink shirt, curious eyes.
Bottom left: charming 70 year old grandmother, silver short softly waved tidy bob, plum cardigan, warm smile and subtle laugh lines. Bottom second: 74 year old grandfather, neatly combed silver hair, thin glasses, navy cardigan, kind eyes.
BOTTOM THIRD and BOTTOM RIGHT are two duplicates of the TOP LEFT woman in the same striped top with EXACTLY the same face, expression, gaze, angle, pose, and identity, changing ONLY her HAIRCUT. Bottom third: sleek chin-length BOB, no bangs, hair curved INWARD against chin, no breeze. Bottom right: hair completely and neatly pulled back into a small high bun, perfectly tidy, NO bangs and NO tendrils. All three versions of this woman have no glasses or other accessories.
Above all keep this new art crisply defined, minimal, and recognizably one illustrated family, consistent clean silhouettes readable at 60 pixels.

</details>

## 수묵담채 초상화와 한 줄 설명 · 2026년 12월 18일

[직접 비교하기](http://127.0.0.1:4299/family/damchae/?style=wash) · [기본 여섯 명과 단발 변형 두 장](../prototypes/family/damchae/base.webp) · [설명을 적용한 여덟 장](../prototypes/family/damchae/custom.webp)

내장 image_gen으로 먼저 [펜과 수채](../prototypes/family/portraits/ink.webp) 원본의 첫 여섯 사람을 참고해 기본 그림을 그렸다. 이 그림을 두 번째 생성의 기준으로 다시 넣었다. 두 장 모두 4열 2행이고 투명 배경이다. 원본은 1774×887이고 비교 페이지는 1280×640 WebP를 쓴다. 개인 사진을 받지 않았다.

**한 명씩 그릴 때 제안하는 기본 문구**

> 기준 그림 속 인물은 {선택한 인물의 기본 특징}입니다. {나이}세의 자연스러운 인상을 수묵담채로 그려 주세요. 머리카락은 먹의 농담을 살린 붓질로, 눈과 입은 가는 펜 선으로 표현해 주세요. 뺨과 옷은 수채로 옅게 물들여 주세요. 정사각형에 머리부터 어깨까지 담고, 정수리부터 턱까지는 높이의 3분의 2로 맞춰 주세요. 배경은 투명하게 두고 작은 원에서도 얼굴이 또렷하게 보이게 해 주세요.

나이가 없으면 나이 문장을 생략한다. 한 줄을 비우면 기본 그림을 쓴다. 한 줄이 있으면 “얼굴형과 구도, 옷은 유지하고 다음 특징만 반영해 주세요. ‘{생김새 한 줄}’”을 덧붙인다. 이름과 음식 메모는 그림 생성에 쓰지 않는다. 다시 그릴 때는 기본 그림을 참조해 같은 가족이 한 장에 모였을 때 그림체와 구도가 맞게 한다.

**비교 화면의 예시**

| 인물 | 기본 | 한 줄에 넣을 수 있는 예시 |
|---|---|---|
| 나 · 37세 | 단발, 줄무늬 셔츠 | 앞머리, 동그란 안경, 올림머리, 긴 웨이브, 올림머리와 안경 |
| 배우자 · 44세 | 녹색 셔츠, 둥근 안경 | 검은 사각 뿔테안경 |
| 첫째 · 10세 | 곱슬머리, 멜빵바지 | 남색 야구 모자 |
| 둘째 · 7세 | 양갈래, 분홍색 상의 | 단발과 빨간 리본 |
| 할머니 · 70세 | 은빛 곱슬머리, 자주색 카디건 | 자주색 안경 |
| 할아버지 · 74세 | 은빛 머리, 남색 카디건 | 흰 콧수염과 턱수염 |

아래는 두 그림을 만들 때 실제로 사용한 문구다. 비교 페이지에서는 각 예시를 미리 그린 그림에 연결한다. 입력한 문장을 저장하거나 이미지 서버에 보내지 않는다.

<details><summary>기본 그림 생성 문구</summary>

Use the supplied illustration solely as the family casting, wardrobe, and precise 4 x 2 position reference for the FIRST SIX PEOPLE. Completely re-illustrate in a NEW STYLE, significantly more stylized, spare, more memorable as individual characters, much more traditional Korean ink-and-light-color painting (한국 수묵담채 인물화) fused with modern elegant editorial PEN and WATERCOLOR. This is an original production asset, a single coherent family portrait sprite sheet. ONE artist. Imagine a contemporary Korean ink painter has lovingly observed their family, and distilled them into a handful of beautifully economical, assured, calligraphic brush strokes each. Intimate, playful warmth, quiet luxury. Faces should look like distinct and charming illustrated characters without tipping into cartoon or realism. Tapered brush-pen lines varying from whisper thin to bold; flowing soft ink-black hair rendered with expressive wide DRY BRUSH strokes revealing some bristle marks, carbon ink blooming to smoky blue-gray; deliberate large unpainted highlights, very sparse translucent watercolor pools with softly feathered edges inside the clothing and hair. Faces luminous pale peach, hanji texture, minimal modeling, a faint fresh persimmon-pink watercolor breath across cheeks. Simplify faces STRONGLY to very few beautifully placed pen marks. Small expressive crescent-shaped dark eyes, small natural pupils for open eyes, distinctive brows, two tiny brush marks for nose, single subtle rose lip accent. Soft oval shapes and iconic silhouettes read beautifully at 60px. Varied expressions. No detailed photoreal anatomy, no pencil shading or busy crosshatching, NO manga, no kawaii, no chibi, no giant round dot eyes, no vector contours, no 3D, no stickers, no comedy caricatures. Contemporary casual clothing in refined washes of indigo, jade green, muted apricot, lotus pink and plum. No period costumes, no scenery, no stamps, no writing or objects.
Strict 2:1 wide transparent PNG. EXACTLY EIGHT SEPARATE portraits at consistent scale, shoulders and head. Four precisely equal square columns, two equal rows. Each has its own square invisible cell. X centers 12.5%,37.5%,62.5%,87.5%. Keep all hair inside its cell and the eyes near 44% of each square's height. Head including hair occupies roughly 66% of square height. Shoulders with a straight crop right above the bottom of own cell. Narrow transparent gutters between, no overlap whatsoever. No visible background even between heads, no decorative strokes outside people.
TOP row: (1) 37-year-old Korean woman, short dark bob parted slightly on one side, faint closed-mouth smile, indigo Breton striped boatneck shirt. (2) 44-year-old Korean man with swept short black hair and thin round glasses, celadon green button-down, a kindly smile. (3) 10-year-old Korean boy with fluffy curls laughing, apricot-yellow and indigo overalls. (4) 7-year-old Korean girl, twin little hair buns tied in red, dusty pink shirt, bright curious eyes.
BOTTOM row: (5) 70-year-old grandmother, pale silvery wavy bob, warm smile with subtle fine laugh lines, plum cardigan. (6) 74-year-old grandfather, brushed silver hair, thin glasses, indigo cardigan, kind smile. (7) and (8) are two alternate portraits of the EXACT SAME WOMAN as in cell 1. Repeat the SAME face, age, angle, smile, eyes, size, position and indigo striped boatneck top of cell 1 in both. Change ONLY these details: (7) same bob and add delicate dark round eyeglasses on her face, small sparkling pearl studs. (8) no glasses, her hair now swept up into a casual high bun with a few loose wisps, happy smiling crescent eyes. The last 2 should unmistakably be the same woman in the same clothing as number 1, overriding the reference image's last two positions. Ensure ALL 8 look unmistakably one unified set of precious Korean brush portraits.

</details>

<details><summary>같은 인물에 한 줄 설명을 더한 그림 생성 문구</summary>

Edit this exact TRANSPARENT production sprite sheet to make the personalized variants for each family member. The reference is the binding style guide and editing target. Keep the same people, poses, face shapes, ages, expressions where not specified, tilt, clothing, crop, exact coordinates, SCALE, same 4x2 2:1 transparent grid. Draw each as a twin portrait by the same artist. Retain the exact contemporary Korean pen and ink plus subtle watercolor style, 수묵담채화, airy broad dry calligraphic brush strokes in the hair, delicate tapered pen, sheer translucent colors, soft grain and unpainted highlights. Retain all negative space. Every portrait looks like it comes from the same book as the source, clearly recognizable at 60 pixels. No scene, no background outside people, no shapes, no lettering, no signatures, no shadows outside anyone. Exactly eight head and shoulders. Make ONLY the following specific customizations:
1 TOP LEFT woman, same face same striped top same pearl earrings, keep the short bob but give it soft feathery BANGS across forehead and let her open her eyes with a soft direct gaze, small almond-shaped Korean eyes with small dark irises and tiny slivers of white. Still the same smile.
2 TOP second man, preserve the same swept hair and green shirt and glasses, but the glasses are now defined dark RECTANGULAR acetate frames, and give him calm OPEN eyes, visible pupils.
3 TOP third laughing boy, keep the curls, clothes and laugh exactly. Add a navy blue BASEBALL CAP above his curls, no lettering no logo.
4 TOP right little girl in pink, same pose and curious eyes. Replace twin buns with a CHIN LENGTH BOB with straight fringe bangs and a small red bow hairclip on one side.
5 LOWER LEFT grandma, preserve her beautiful wavy silver hair and warm plum outfit; add round burgundy reading glasses and give her gentle OPEN eyes with softly inked small dark irises gazing at us, same smile.
6 LOWER second grandpa, full silver hair, same outfit, keep his glasses but add a neat short silver mustache and small tidy silver beard. Open his smiling eyes slightly.
7 LOWER third is another version of the first 37-year-old woman with same smile and indigo striped shirt. REMOVE glasses. Give her long loose wavy dark hair falling to the shoulders and an easy natural sideways glance with open eyes. Keep shoulders inside own cell!
8 LOWER right is also the same woman in the striped shirt, keep the high messy bun, ADD thin dark round eyeglasses, eyes smiling as in the reference.
Natural open eyes must remain understated and SMALL painted with economical brushwork. No manga, no big round eyes, no cutesy cartoon effect or excess detail, retain the artistry of the example. All hair must sit inside the square cells. Exactly four portraits to each row, all on TRANSPARENCY.

</details>

## [가족 여덟 명](../mobile/assets/family/portraits.webp)

위 왼쪽부터 단발, 동그란 안경, 곱슬머리, 양갈래, 아래 왼쪽부터 할머니, 할아버지, 올림머리, 야구 모자다. 그림을 바꿔도 이름과 어른·아이 구분은 유지한다.

<details><summary>캐릭터 생성 문구</summary>

Create a polished professional hand-painted Korean family character sprite sheet on a TRANSPARENT background. Wide 2:1 canvas divided implicitly into EXACTLY FOUR EQUAL COLUMNS and TWO EQUAL ROWS with 8 equally sized invisible SQUARE cells. Exactly 8 independent, separate editorial character portraits with one centered inside each cell, no visible grid, no text, no letters, no icons or backplates, nothing in the gaps. Face centers at x=12.5%,37.5%,62.5%,87.5%, y=25%,75%. Keep a clear safe gutter of transparent space along EVERY cell edge, no overlaps or hair crossing the edges. Each individual illustrated asset should be a charming Korean person, front-facing, looking at viewer, cheerful smile at a family table. A rounded large head, neck and shoulders, short upper torso, all torsos at very similar height and ending in a perfectly level flat base within their cell, no arms or hands. Consistent high-end Korean picture book aesthetic, artisan gouache and colored pencil on paper with tactile grain, very clean defined silhouettes, delicate dark warm umber strokes, warm peachy faces with rosy cheeks, expressive dark little oval eyes, subtle nose, varying genuine smiles, unique hairstyles, endearing without exaggeration. Draw 8 and only 8 people. TOP ROW LEFT TO RIGHT: 1. adult woman with neat dark chestnut bob and side part, striped navy and white boatneck top, 2. adult man with short dark swept hair and round tortoiseshell glasses wearing a deep muted teal collared shirt, 3. laughing little boy with short fluffy brown curly hair and denim overalls over a butter yellow shirt, 4. little girl with twin high buns, coral hair ties, wearing a dusty rose Peter Pan collar blouse. BOTTOM ROW: 5. older Korean grandmother with a softly waving short SILVER bob, rosy cheeks, laugh lines and plum cardigan. 6. older Korean grandfather with silver side-parted hair, fine round glasses, soft smile and blue cardigan. 7. adult woman with high hair bun, wearing a lilac knit sweater, 8. teenage boy with blue baseball cap and sea-green sweatshirt. All wear everyday clothing, no decorations, no background, no shadows outside silhouettes, avoid black masses, no emoji, no manga. The two senior people must be as warm, appealing and detailed as the others. This is a precision production atlas, keep 4 by 2 exact regular equal spacing.

</details>

## [한식 식탁](../mobile/assets/family/table.webp)

식탁은 배경 그림이다. 밥그릇 수와 음식 종류는 실제 인분이나 추천 메뉴와 연결되지 않는다.

<details><summary>식탁 생성 문구</summary>

A single isolated illustrated dining table asset for a premium Korean family cookbook interface. TRANSPARENT background. Very wide landscape. Exact front view across the length of one SINGLE long thin horizontal rectangular dining table, seen from slightly above so the tabletop and a sliver of the front edge are visible. It is a wide band that should be around 6 to 7 times as wide as it is high. It must run along a completely straight horizontal baseline. No legs. No chairs. No people. No room. Gently rounded corners and soft pale celadon and white gingham linen cloth with a tiny dark teal double stitched hem on the front edge, understated. On it are four small visually separate place settings in one perfectly horizontal line, evenly spaced at the quarter centers. Each has a small rice bowl in white Korean porcelain with a single hand-painted blue stripe, mound of rice, slim steel spoon and chopsticks. Between the four settings a few tiny Korean banchan dishes, leafy greens, red kimchi and golden rolled egg. Draw a coherent, very neat and delicious family meal. Handmade Korean picture book style with delicate gouache and colored pencil on paper, luminous pastel colors, very fine lines, lightly tactile, clear even at small size, premium commercial illustration. Center the entire table width in frame showing both corners and keeping tiny left right margins, remaining space transparent, no white background, no shadows outside silhouette, no text, no badges, no other objects.

</details>

## 나이에 맞추기 · 12월 18일 후속 시안

원래 캐릭터 8명의 그림을 참조해 내장 image_gen으로 다섯 장을 따로 만들었다. 나이별로 다른 그림 40개를 준비했다. 각 파일의 얼굴 순서는 원래 캐릭터와 같다. 앱에서는 나이를 입력할 때 이미 저장된 그림을 골라 표시한다. 사용자가 입력한 나이나 가족 사진을 이미지 생성 도구로 보내지 않는다. 이름·나이·그림 설정은 기존 가족 정보와 함께 저장한다.

- [0~12세](../mobile/assets/family/child.webp)
- [13~19세](../mobile/assets/family/teen.webp)
- [20~44세](../mobile/assets/family/adult.webp)
- [45~64세](../mobile/assets/family/mature.webp)
- [65~100세](../mobile/assets/family/senior.webp)

나이를 비워 두거나 **나이에 맞추기**를 끄면 [기본 그림](../mobile/assets/family/portraits.webp)을 보여준다. 연령대는 그림을 바꾸기 위한 예시 기준이다. 15세와 35세의 차이처럼 작은 화면에서 구분이 미묘한 그림도 있다. 실제 사람의 외모를 예측하지 않는다.

D의 새 식탁에는 [밥그릇과 수저](../mobile/assets/family/setting.svg)를 한 자리씩 그린다. 직접 그린 SVG와 민트 체크무늬를 조합했다. 기존 [한식 식탁](../mobile/assets/family/table.webp)은 이전 시안과 함께 보존했다.

<details><summary>참조 그림과 함께 다섯 번 사용한 생성 문구</summary>

각 요청에는 아래 공통 문구 뒤에 그 연령대에 해당하는 문단 하나를 붙였다. 투명 배경으로 생성했다.

Create one game-quality 2:1 transparent PNG sprite sheet. This is an AGE VARIANT of the 8 original illustrated Korean family avatars in the reference artwork. Keep the entire canvas, positions, identity, distinctive hairstyles, same facial expressions, clothes and illustration style strictly consistent. Four equal columns and two equal rows of exactly EIGHT busts. Center each portrait at (12.5%, 37.5%, 62.5%, 87.5%) across and 25% and 75% down. NO CROSSING CELL BOUNDARIES. Leave at least a small transparent margin on ALL edges of each equal square. Flat base of shoulders in each row, all on the same baseline near 48% and 98%. Full top hair and shoulders must be visible. Same warm Korean illustrated cookbook style, fine textured colored pencil and hand-painted gouache, clean detailed highlights, warm rosy faces. Keep simple eyes and expressions just like the reference, no photorealism. Keep order. Top left 1) side parted shoulder-length bob woman in a white/navy striped shirt, 2) man with swept hair, dark round spectacles and dark forest green collared shirt, 3) man with curly hair and crescent laughing eyes, yellow shirt and denim overalls, 4) woman with twin buns and coral hair ties, rose pink peter pan collar top. Bottom left 5) woman with short voluminous wavy bob in plum cardigan floral collar, cheerful eyes closed, 6) man with side part and fine round metal spectacles, navy cardigan and checked shirt, 7) woman with a high bun in lavender knit, 8) man with navy baseball cap and sea-green T-shirt. No props, no shadows, no grid, no backdrop, no numbering, no letters, transparent background.

**0~12세**

Show ALL EIGHT AS YOUNG KOREAN CHILDREN about 6 years old. Even both of the old people in the bottom row must now be small CHILD versions of themselves with soft dark brown hair. All 8 are smiling, rosy cheeks, round little faces, large heads, little shoulders, button noses. Keep recognizable glasses, clothes and hairstyles scaled for a child.

**13~19세**

ALL EIGHT AS KOREAN TEENS around 16 years old. Age down the older adults including bottom left and age up the little children. All 8 have full chestnut dark hair, fresh smooth faces, adolescent proportions, playful and happy, no grays or lines. Keep glasses and clothes. Slightly leaner face shape, natural smiles.

**20~44세**

ALL EIGHT AS YOUNG KOREAN ADULTS in their early 30s. All have rich dark brown hair with no gray at all and smooth cheeks, adult jawlines. The kids must grow up, and the two grandparents must become bright young adults with dark hair, retaining clothing and recognizable hairstyles and glasses.

**45~64세**

ALL EIGHT AS MIDDLE AGED KOREAN ADULTS about 54 years old. Everyone including the original children must become middle aged. Mostly dark chestnut hair with subtle pepper and salt at temples and a few visible pale streaks over dark hair on each, slight warm delicate laugh lines by eyes and mouth, fuller grown adult features, warm confident adults in their prime. No completely white hair; a still youthful look, between the ages of the original parents and grandparents.

**65~100세**

ALL EIGHT AS HAPPY KOREAN GRANDPARENTS in their 70s. Even the children at top right must now be smiling seniors. Every single one has silver-gray or pearl white hair and eyebrows, delicate warm wrinkles, clear crow's feet and laugh lines, mature face shape. Keep youthful hairstyle of each but silver white hair. Make them sweet, charming and lively just like the smiling grandmother in plum and grandfather in navy in the reference.

</details>

## 우리 가족 초상화 비교 · 2026년 12월 18일

[세 그림체 비교](http://127.0.0.1:4298/family/portraits/) · [펜과 수채](../prototypes/family/portraits/ink.webp) · [인물화](../prototypes/family/portraits/atelier.webp) · [사진풍](../prototypes/family/portraits/studio.webp)

얼굴과 어깨 비율을 실제 사람에 가깝게 맞추고 시선과 미소를 다르게 그렸다. 내장 image_gen으로 가상의 인물 여덟 명을 세 가지 그림체로 각각 만들었다. 사진풍도 생성한 예시이며 가족 사진이나 실제 가족 정보는 쓰지 않았다. 투명한 원본을 비율 그대로 1024×512 WebP로 저장했다. 세 안을 비교하는 동안 기존 다섯 단계 연령별 그림은 유지한다.

<details><summary>① 펜과 수채 생성 문구</summary>

Premium minimalist Korean editorial portrait illustration. A very DESIGNERLY, GRAPHIC, handmade fashion-sketch art direction. Very sparse, single-weight dark indigo ink drawing from life with expressive varied fine contours, matte cut-paper shapes of hair, crisp reserved white highlights, large irregular flat translucent washes of two or three exquisite pigments. Natural facial anatomy drawn with a few precise marks, specifically delicate eyelids with small irises, the planes of a real nose, elegant short lip lines and expressive eyebrows. Faces predominantly white with barely-there muted skin-color washes; subtle airy blush tones in the gouache and muted dark jade, cobalt and dusky pink clothes. Broad graphic silhouettes, intentional negative space and beautiful paper grain. Sophisticated, quiet adult editorial portraiture for a luxury art direction, like a hand sketched fashion journal portrait, absolutely not a photograph or 3D; no photorealism, gradients, airbrushing, tonal rendering, round emoji eyes, anime or exaggerated features. No frames, lettering or symbols.

A production asset for a beautifully art-directed high-end Korean culinary app. Exactly EIGHT individual head-and-shoulder portraits of a fictional contemporary Korean family for an elegant fashion sketchbook. Entirely transparent background. 2:1 wide format. An absolutely precise contact sheet of FOUR EQUAL COLUMNS x TWO EQUAL ROWS. Each person is centered in their own equal SQUARE cell. Center x positions 12.5%,37.5%,62.5%,87.5% across EACH row. Top of hair just within own cell. Leave a slim transparent margin at the sides. Even horizontal flat baseline across each of the clothed upper chests slightly above 50% and 100% of the canvas. No clipping the hair, no bodies touching, absolutely no crossing cell edges. Each portrait floats individually on TRANSPARENCY, no frames, no borders, no circles, no text, no visible grid, no hats beyond the one specified, no props or hands.
NATURAL human anatomy and authentic expressions are of utmost importance. Heads at real proportions relative to shoulders, natural Korean features and diverse faces, life-size narrow almond eyes, realistic noses with shaped bridges, subtle natural lip shades, soft varied expressions, asymmetric gentle smiles and real-life unposed character. No doll heads, NO cartoons, NO anime, NO caricatures, NO oversized sparkling eyes, NO drawn-on blush, NO uniform toothy grins. Most mouths closed. Slightly different natural angles, each looking forward or slightly to the side. Dress them in quietly stylish knitwear, premium everyday fabrics in muted tones. Fully clothed.
Top row left to right: 1) 37 year old Korean woman, chin-length dark brown bob tucked behind one ear, navy striped cotton shirt, understated warm smile; 2) 44 year old Korean man, neatly swept dark hair and fine round tortoise glasses, forest-green collared shirt, calm and gentle; 3) 10 year old Korean boy, loose curls, muted mustard cotton shirt and denim overalls, a genuine laugh; 4) 7 year old Korean girl with two small hair buns and dusty rose shirt, soft curious smile.
Bottom row left to right: 5) 70 year old Korean grandmother with wavy silvery short bob and plum cardigan, graceful smile and actual fine laugh lines; 6) 74 year old Korean grandfather, side-parted silver-gray hair, round wire glasses and navy cardigan, kind half-smile; 7) 32 year old Korean woman with an elegant high hair knot, lilac knit, composed expression; 8) 16 year old Korean teenage boy, understated navy baseball cap and sage tee, smile with lips together.

</details>

<details><summary>② 인물화와 ③ 사진풍 생성 문구</summary>

각 요청은 아래 그림체 문구 하나와 빈 줄, 공통 구도 문구를 이어서 썼다.

**② 인물화**

Naturalist fine-art PORTRAIT PAINTINGS by a skilled contemporary portrait painter for an upscale independent Korean lifestyle magazine. Likeness drawn from life, close to photographic anatomy. Subtle, visible directional gouache brushwork in skin, sculpted cheekbones, light and shadow in broad patches of color, selective finely drawn eyebrows, confident painterly strokes in clothing and hair. Naturalistic and quiet, tasteful cool shadows and subtle skin warmth. Elegant and tangible at small size. No ink outlines and no storybook charm. The final image MUST look like a real human portrait painted from life.

**③ 사진풍**

TRUE PHOTOGRAPHY. Eight photorealistic cut-outs from a luxury family portrait studio session in Seoul, shot on a full frame camera with an 85mm portrait lens. Real skin texture, individual flyaway hair and hair wisps, accurate facial proportions, real fabric, contemporary family, very gentle soft window lighting, consistent light direction, natural nuances, refined neutral color grade with cool shadows. Believable everyday people, neither catalogue models nor characters. Zero illustration, no graphics, no 3D render, no artificial smoothing. High-end candid family photography.

**공통 구도**

A production asset for a beautifully art-directed high-end Korean culinary app. Exactly EIGHT individual head-and-shoulder portraits of a fictional contemporary Korean family under soft daylight. Entirely transparent background. 2:1 wide format. An absolutely precise contact sheet of FOUR EQUAL COLUMNS x TWO EQUAL ROWS. Each person is centered in their own equal SQUARE cell. Center x positions 12.5%,37.5%,62.5%,87.5% across EACH row. Top of hair just within own cell. Leave a slim transparent margin at the sides. Even horizontal flat baseline across each of the clothed upper chests slightly above 50% and 100% of the canvas. No clipping the hair, no bodies touching, absolutely no crossing cell edges. Each portrait floats individually on TRANSPARENCY, no frames, no borders, no circles, no text, no visible grid, no hats beyond the one specified, no props or hands.
NATURAL human anatomy and authentic expressions are of utmost importance. Heads at real proportions relative to shoulders, natural Korean features and diverse faces, life-size narrow almond eyes, realistic noses with shaped bridges, subtle natural lip shades, soft varied expressions, asymmetric gentle smiles and real-life unposed character. No doll heads, NO cartoons, NO anime, NO caricatures, NO outlined features, NO oversized sparkling eyes, NO drawn-on blush, NO uniform toothy grins. Most mouths closed. Slightly different natural angles, each looking forward or slightly to the side. Dress them in quietly stylish knitwear, premium everyday fabrics in muted tones. Fully clothed.
Top row left to right: 1) 37 year old Korean woman, chin-length dark brown bob tucked behind one ear, navy striped cotton shirt, understated warm smile; 2) 44 year old Korean man, neatly swept dark hair and fine round tortoise glasses, forest-green collared shirt, calm and gentle; 3) 10 year old Korean boy, loose curls, muted mustard cotton shirt and denim overalls, a genuine laugh; 4) 7 year old Korean girl with two small hair buns and dusty rose shirt, soft curious smile.
Bottom row left to right: 5) 70 year old Korean grandmother with wavy silvery short bob and plum cardigan, graceful smile and actual fine laugh lines; 6) 74 year old Korean grandfather, side-parted silver-gray hair, round wire glasses and navy cardigan, kind half-smile; 7) 32 year old Korean woman with an elegant high hair knot, lilac knit, composed expression; 8) 16 year old Korean teenage boy, understated navy baseball cap and sage tee, smile with lips together.

</details>

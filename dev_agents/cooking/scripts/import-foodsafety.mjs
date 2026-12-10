// 식품안전나라 "조리식품의 레시피 DB"(COOKRCP01)를 받아 mobile/public-recipes.js로 바꾼다.
// 키는 .env.local의 FOODSAFETY_KEY에서 읽고, 결과 파일에는 넣지 않는다.
// 사용: node scripts/import-foodsafety.mjs            (API에서 받기)
//       node scripts/import-foodsafety.mjs a.json b.json (받아 둔 파일로 만들기)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function load() {
  const files = process.argv.slice(2);
  if (files.length) return files.flatMap(f => JSON.parse(readFileSync(f, 'utf8')).COOKRCP01.row || []);
  const envFile = join(root, '.env.local');
  const key = process.env.FOODSAFETY_KEY || (existsSync(envFile) ? (readFileSync(envFile, 'utf8').match(/^FOODSAFETY_KEY=(.+)$/m) || [])[1]?.trim() : '');
  if (!key) throw new Error('.env.local에 FOODSAFETY_KEY가 없어요.');
  const rows = [];
  for (let start = 1; ; start += 1000) {
    const res = await fetch(`http://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${start}/${start + 999}`);
    const body = (await res.json()).COOKRCP01;
    if (!body?.row) { if (start === 1) throw new Error(body?.RESULT?.MSG || '응답이 비었어요.'); break; }
    rows.push(...body.row);
    if (rows.length >= Number(body.total_count)) break;
  }
  return rows;
}

// 집밥에 가까운 메뉴만 남긴다. 경연용·서양식·디저트 느낌의 메뉴는 뺀다.
const HOMEY = /(국|찌개|탕|조림|볶음|무침|나물|전$|찜|구이|장아찌|김치|덮밥|비빔밥|김밥|주먹밥|죽$|국수|칼국수|수제비|잡채|불고기|제육|떡볶이|냉면|카레|짜장|부침|장조림|말이|겉절이|쌈|솥밥|밥$|산적|볶음밥|냉국|전골|두루치기|강정|떡국|만두)/;
const FOREIGN = /(샐러드|소스|파스타|스파게티|스테이크|리조또|스프|수프|타르트|라따뚜이|그라탕|무스|테린|뇨끼|크림|퓨레|퓌레|롤|카나페|피자|버거|샌드위치|토르티야|또띠아|키쉬|오븐|요거트|요구르트|딸기|바나나|망고|키위|파인애플|블루베리|석류|아보카도|치즈|버터|라떼|쿠키|머핀|케이크|젤리|양갱|스튜|커리|타코|브루스케타|함박|커틀릿|그라놀라|퀴노아|곤약|두유|와사비|초밥|리코타|발사믹|허브|레몬|오렌지|자몽|복분자|오디|사과|배숙|참외|수박|멜론|베리|칠리|머스타드|마요|케찹|케첩|굴라쉬|빠에야|뮤즐리|쿠스쿠스|라자냐|부리또|월남|팟타이|똠양|나시|미고랭|짜조|딤섬|호떡|와플|팬케이크|과일|코코넛|사모사|룰라이드|카르네|튀밥|와인|포도|다이어트|양고기|과카몰리|나가사키|탄두리|토마토|비트|콜라비|함초|오미자|유자|감귤|단감|미숫가루|화전|락교|L\.)/;
const COURSE = { '국&찌개': '국', '반찬': '반찬', '일품': '한끼', '밥': '한끼' };

const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const https = u => clean(u).replace(/^http:\/\//, 'https://');

function ingredients(text, title) {
  const out = [], seen = new Set();
  const titleKey = title.replace(/\s/g, '');
  for (let line of String(text || '').split('\n')) {
    line = line.replace(/^[●•·\-\s]*/, '').replace(/^\[[^\]]*\]\s*/, '').replace(/^[^:：,]{0,10}[:：]\s*/, '').replace(/^재료\s+/, '');
    if (!line.trim() || line.replace(/\s/g, '') === titleKey) continue;
    for (let token of line.split(/,(?![^()]*\))/)) {
      token = clean(token);
      if (!token) continue;
      const m = token.match(/^([^\d(（½⅓¼⅔¾]+?)\s*(?:\(([^)]*)\))?\s*([\d½⅓¼⅔¾].*)?$/);
      if (!m) continue;
      let name = clean(m[1]).replace(/\s*(약간|적당량|조금|少許)$/, '');
      const quantity = clean([m[3], m[2] && /[\d½⅓¼]/.test(m[2]) ? `(${m[2]})` : ''].filter(Boolean).join(' '));
      if (!name || name.length > 14 || /^(고명|양념|양념장|소스|육수|주재료|부재료|재료|드레싱|반죽|기타)$/.test(name)) continue;
      if (!/[가-힣]/.test(name)) continue;
      if (seen.has(name)) continue;
      seen.add(name);
      out.push(quantity ? { name, quantity } : { name });
    }
  }
  return out;
}

function steps(r) {
  const out = [];
  for (let i = 1; i <= 20; i++) {
    const raw = r[`MANUAL${String(i).padStart(2, '0')}`];
    let text = clean(raw).replace(/^\d+\s*[.)]\s*/, '').replace(/([.다요])[a-z]$/, '$1').replace(/\s[a-z]$/, '');
    if (text) out.push({ title: `${out.length + 1}단계`, text });
  }
  return out;
}

const rows = await load();
const byName = new Map();
for (const r of rows) {
  const course = COURSE[r.RCP_PAT2];
  const title = clean(r.RCP_NM);
  if (!course || !title || !r.ATT_FILE_NO_MAIN) continue;
  if (!HOMEY.test(title.replace(/\s/g, '')) || FOREIGN.test(title)) continue;
  const list = ingredients(r.RCP_PARTS_DTLS, title), how = steps(r);
  if (list.length < 2 || how.length < 2) continue;
  const key = title.replace(/\s/g, '');
  if (byName.has(key)) continue;
  byName.set(key, {
    id: `fsk-${r.RCP_SEQ}`,
    title,
    dish: title,
    course,
    method: clean(r.RCP_WAY2) || undefined,
    photo: https(r.ATT_FILE_NO_MAIN),
    ingredients: list,
    steps: how,
    tip: clean(r.RCP_NA_TIP) || undefined,
    kcal: Number(r.INFO_ENG) || undefined,
  });
}
const recipes = [...byName.values()];
const count = recipes.reduce((m, r) => (m[r.course] = (m[r.course] || 0) + 1, m), {});
const header = `/* 식품안전나라 "조리식품의 레시피 DB"(COOKRCP01) 공공데이터. scripts/import-foodsafety.mjs로 만든다. 직접 고치지 말 것. */\n`;
writeFileSync(join(root, 'mobile/public-recipes.js'), `${header}window.TABLE_PUBLIC_RECIPES=${JSON.stringify(recipes)};\n`);
console.log(`받은 레시피 ${rows.length}개 → 남긴 레시피 ${recipes.length}개`, count);

// 식품안전나라 "조리식품의 레시피 DB"(COOKRCP01)를 받아 mobile/public-recipes.js로 바꾼다.
// 키는 .env.local의 FOODSAFETY_KEY에서 읽고, 결과 파일에는 넣지 않는다.
// 사용: node scripts/import-foodsafety.mjs            (API에서 받기)
//       node scripts/import-foodsafety.mjs a.json b.json (받아 둔 파일로 만들기)
//       node scripts/import-foodsafety.mjs --photos-only pairs.json (확인한 큰 사진 경로만 추가)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const photosOnly=process.argv[2]==='--photos-only';
async function load() {
  const files = process.argv.slice(photosOnly?3:2);
  if (files.length) return files.flatMap(f => JSON.parse(readFileSync(f, 'utf8')).COOKRCP01.row || []);
  const envFile = join(root, '.env.local');
  const key = process.env.FOODSAFETY_KEY || (existsSync(envFile) ? (readFileSync(envFile, 'utf8').match(/^FOODSAFETY_KEY=(.+)$/m) || [])[1]?.trim() : '');
  if (!key) throw new Error('.env.local에 FOODSAFETY_KEY가 없어요.');
  const rows = [];
  for (let start = 1; ; start += 1000) {
    const res = await fetch(`https://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${start}/${start + 999}`);
    const body = (await res.json()).COOKRCP01;
    if (!body?.row) { if (start === 1) throw new Error(body?.RESULT?.MSG || '응답이 비었어요.'); break; }
    rows.push(...body.row);
    if (rows.length >= Number(body.total_count)) break;
  }
  return rows;
}

// 집밥에 가까운 메뉴만 남긴다. 경연용·서양식·디저트 느낌의 메뉴는 뺀다.
const HOMEY = /(국|찌개|탕|조림|볶음|무침|나물|전$|찜|구이|장아찌|김치|덮밥|비빔밥|김밥|주먹밥|죽$|국수|칼국수|수제비|잡채|불고기|제육|떡볶이|냉면|카레|짜장|부침|장조림|말이|겉절이|쌈|솥밥|밥$|산적|볶음밥|냉국|두루치기|강정|떡국|만두)/;
const FOREIGN = /(샐러드|소스|파스타|스파게티|스테이크|리조또|스프|수프|타르트|라따뚜이|그라탕|무스|테린|뇨끼|크림|퓨레|퓌레|롤|카나페|피자|버거|샌드위치|토르티야|또띠아|키쉬|오븐|요거트|요구르트|딸기|바나나|망고|키위|파인애플|블루베리|석류|아보카도|치즈|버터|라떼|쿠키|머핀|케이크|젤리|양갱|스튜|커리|타코|브루스케타|함박|커틀릿|그라놀라|퀴노아|곤약|두유|와사비|초밥|리코타|발사믹|허브|레몬|오렌지|자몽|복분자|오디|사과|배숙|참외|수박|멜론|베리|칠리|머스타드|마요|케찹|케첩|굴라쉬|빠에야|뮤즐리|쿠스쿠스|라자냐|부리또|월남|팟타이|똠양|나시|미고랭|짜조|딤섬|호떡|와플|팬케이크|과일|코코넛|사모사|룰라이드|카르네|튀밥|와인|포도|다이어트|양고기|과카몰리|나가사키|탄두리|토마토|비트|콜라비|함초|오미자|유자|감귤|단감|미숫가루|화전|락교|L\.)/;
// 집에서 자주 안 쓰는 재료·낯선 메뉴. 오래 걸리는 갈비·수육·전골은 여기서 빼고 시간 기준(앱의 estMinutes)으로 주말에만 추천한다. 검색에는 남기고, 첫 화면 추천에서만 뺀다(everyday:false).
const RARE = /(매생이|가자미|아귀|조기|민어|장어|꼬막|전복|주꾸미|쭈꾸미|낙지|홍합|굴|관자|멍게|골뱅이|새뱅이|대하|꽃게|게살|병어|금태|대구|코다리|동태|명태|황태|북어|삼치|꽁치|갈치|광어|연어|도토리묵|청포묵|묵|송이|인삼|수삼|더덕|도라지|두릅|머위|비름|민들레|아욱|토란|우렁|방아|곰피|톳|쑥|함초|파래|미나리|달래|냉이|돌나물|취나물|고구마순|고사리|시래기|곤드레|연근|우엉|마$|마 |마전|마들깨|구기자|흑임자|흑마늘|견과|호두|잣|은행|누룽지|옹심이|조랭이|완탕|탕평채|맥적|너비아니|양장피|오리|닭날개|닭봉|초계|전골|강정|탕수|꼬치|말이|화전|장떡|룰라|보리|귀리|현미|잡곡|팥|씨앗|대추|녹담|묵계|꽃밥|옥음밥|컵밥|영양밥|떡갈비|완자|피시볼|삼합|계만두|미옹|낙전새|떡순이|향향|알콩달콩|웰빙|카레튀김|바비큐|폭립|콜리플라워|미소|호박잎|배구이|매실|흰살|깐풍|먹골배|강황|비타|오색|삼색|알록달록|새싹|무순|포두부|또옥|무른밥|근채류|죽순|소보로|찹쌀|콩가루|고추김치|파프리카 물김치|배물김치|양지|샤브|된장냉국|산나물|봄나물|봄주먹밥|뿌리채소|검은콩|백태|백김치)/;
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
// Keep the original URL as the review/exclusion key. A larger variant must belong to that row.
const largePhotos=new Map();
for(const r of rows){
  const small=https(r.ATT_FILE_NO_MAIN), large=https(r.ATT_FILE_NO_MK||'');
  if(small && large!==small && /^https:\/\/www\.foodsafetykorea\.go\.kr\/(uploadimg\/|common\/ecmFileView\.do\?)/.test(large)){
    largePhotos.set('fsk-'+r.RCP_SEQ+'|'+small,large);
  }
}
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
    everyday: !RARE.test(title),
  });
}
const output=join(root,'mobile/public-recipes.js');
const recipes = photosOnly ? JSON.parse(readFileSync(output,'utf8').split('window.TABLE_PUBLIC_RECIPES=')[1].trim().replace(/;$/,'')) : [...byName.values()];
for(const recipe of recipes){
  const large=largePhotos.get(recipe.id+'|'+recipe.photo);
  if(large)recipe.photoLarge=large;
}
if(photosOnly&&!recipes.some(r=>largePhotos.has(r.id+'|'+r.photo)))throw Error('기존 레시피와 일치하는 큰 사진이 없어요.');
const count = recipes.reduce((m, r) => (m[r.course] = (m[r.course] || 0) + 1, m), {});
const daily = recipes.filter(r => r.everyday).reduce((m, r) => (m[r.course] = (m[r.course] || 0) + 1, m), {});
const header = `/* 식품안전나라 "조리식품의 레시피 DB"(COOKRCP01) 공공데이터. scripts/import-foodsafety.mjs로 만든다. 직접 고치지 말 것. */\n`;
writeFileSync(output, `${header}window.TABLE_PUBLIC_RECIPES=${JSON.stringify(recipes)};\n`);
console.log(`받은 레시피 ${rows.length}개 → 남긴 레시피 ${recipes.length}개`, count, '첫 화면 추천용', daily);

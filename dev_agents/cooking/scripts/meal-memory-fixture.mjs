import { readFile } from 'node:fs/promises';

// Synthetic family from the D-3 worksheet. Only read the fixture section.
export const fixtureTime = new Date('2026-12-15T18:00:00+09:00');
export async function memoryFixture() {
  const worksheet = await readFile(new URL('../docs/rag-questions.md', import.meta.url),'utf8');
  const fixture = worksheet.split('## 질문과 정답표')[0];
  const rows = fixture.split('\n').filter(l=>l.startsWith('|')).map(l=>l.slice(1,-1).split('|').map(c=>c.trim()));
  const entries = rows.filter(([id])=>/^[MX]\d{2}$/.test(id)).map(([id,day,title,note])=>({
    id, date:'2026-'+day.replace('/','-')+'T12:00:00+09:00',title,note
  }));
  const recipes = rows.filter(([id])=>/^R\d{2}$/.test(id)).map(([id,title,body])=>{
    const [ingredients, ...rest] = body.split('. ');
    return {id,title,ingredients:ingredients.split(', ').map(name=>({name})),
      steps:rest.slice(1).map(text=>({text})),sample:false};
  });
  return { entries:entries.filter(e=>e.id.startsWith('M')), otherEntries:entries.filter(e=>e.id.startsWith('X')), recipes,
    family:{members:[{id:'child',name:'아이',kind:'child',allergyStatus:'specified',allergens:['땅콩']}]},
    pantry:{ingredients:[{name:'두부',quantity:'한 모',useBy:'2026-12-15'},{name:'달걀',quantity:'3개',useBy:'2026-12-18'},
      {name:'당근',quantity:'1개',useBy:'2026-12-19'},{name:'대파',quantity:'반 대'}],staples:['간장','참기름','식용유','소금']}
  };
}
export function seedMemory(store, fixture) {
  for (const name of ['entries','pantry','family','recipes']) store.write(name,0,fixture[name]);
}

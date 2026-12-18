// Structured evidence from a family's saved recipes, exclusions and pantry.
import pantry from '../mobile/pantry.js';
import family from '../mobile/family.js';
import { asksForecast, mayStateMenuPreference, mealTiming, questionPreferences, retrieveMenus, statedWeather } from './menu-retrieval.mjs';

const list = value => Array.isArray(value) ? value : [];
const str = value => typeof value === 'string' ? value.trim() : '';
const key = value => str(value).replace(/\s/g, '').normalize('NFKC').toLowerCase();
const genericIngredient = /드레싱|시판|혼합|믹스|가공품|제품|양념장|소스/;
const wantsMenu = /추천|골라(?:\s*(?:줘|주|줄|봐|보)|[?.!]|$)|뭐.{0,4}(?:해\s*먹|먹(?:지|을|자|어)|만들)|무엇을?\s*(?:먹|만들)|메뉴.{0,4}있|어울리는\s*(?:메뉴|요리)|뭘\s*(?:먹|만들)/;
// Pantry mentions express a preference unless the user explicitly rules out shopping.
function stockPreference(question) {
  if (/장\s*(?:보기\s*없이|보지\s*않고|안\s*보고)|(?:재료|있는\s*(?:것|거|걸)|보유한\s*것)(?:들)?\s*(?:로|으로)?만/.test(question)) return 'only';
  return /냉장고|냉털|냉장실|찬장|재고|집에.{0,6}있|있는\s*재료|남은\s*재료|재료.{0,6}(?:먼저|부터|털)/.test(question) ? 'prefer' : 'any';
}
const wantsStock = /냉장고|양념\s*찬장|재고|재료.{0,8}(?:있|없|빠|부족|모자)|뭐.{0,5}(?:없|빠|부족)|장보기/;
const wantsRestrictions = /피하[는던]|제외.{0,4}재료|알레르기|성분|(?:아이|애).{0,14}(?:먹어도|먹을 건데|괜찮)/;
const wantsRecipe = /레시피|조리법|재료.{0,4}들어|고기.{0,6}들어/;

export function isRecipeQuestion(question) {
  if (/(어제|그저께|지난주|지난번).{0,16}뭐.{0,5}(해\s*)?먹었/.test(question) && !wantsStock.test(question) && !wantsRecipe.test(question)) return false;
  if (statedWeather(question) && !/어제|그저께|지난|먹었|했었/.test(question)) return true;
  if (mayStateMenuPreference(question)) return true;
  return [wantsMenu, wantsStock, wantsRestrictions, wantsRecipe].some(pattern => pattern.test(question));
}

function evidence(type, id, title, href, value) {
  return {type, id, title, href, fields:[{label:title, value}]};
}

function savedRecipes(raw) {
  return list(raw).filter(r => r && str(r.id) && str(r.title) && !r.external && !r.sample)
    .map(r => ({id:r.id, title:str(r.title), dish:str(r.dish), course:str(r.course), servings:r.servings,
      ingredients:list(r.ingredients).filter(i=>i && str(i.name)),
      steps:list(r.steps).map(s=>str(s?.text)).filter(Boolean),
      contains:list(r.contains).filter(x=>typeof x==='string'), check:list(r.check).filter(x=>typeof x==='string')}));
}

export function recipeAnswer(snapshot, question, now, searchHistory) {
  const stock = pantry.normalize(snapshot.pantry?.data);
  const profile = family.normalize(snapshot.family?.data);
  const recipes = savedRecipes(snapshot.recipes?.data);
  const weather = statedWeather(question);
  const menuRequested = wantsMenu.test(question) || Boolean(weather);
  const {search,excluded:questionDislikes} = menuRequested || mayStateMenuPreference(question)
    ? questionPreferences(question, recipes, stock) : {search:question, excluded:[]};
  const recommendation = menuRequested || (questionDislikes.length>0 && !wantsRecipe.test(question) && !wantsStock.test(question));
  const q = key(search);
  const named = recipes.filter(r=>[r.title,r.dish].some(n=>n && q.includes(key(n))));
  const timing = mealTiming(question, now);
  if (recommendation && (asksForecast(question) || (!weather && /날씨|예보/.test(question)))) {
    return {status:'scope',answer:'어떤 날씨에 맞춰 고를까요? “너무 덥다”나 “내일 비가 올 것 같아”처럼 알려주세요.',sources:[]};
  }
  const due = stock.ingredients.filter(i=>i.useBy===timing.dueDate).map(i=>pantry.key(i.name));
  const expired = new Set(stock.ingredients.filter(i=>i.useBy && i.useBy < timing.date).map(i=>pantry.key(i.name)));
  const members = profile.members;
  const exclusions = [...new Set(members.flatMap(m=>m.allergens))];
  const freeform = members.some(m=>str(m.note) && m.allergyStatus!=='none');
  const familySource = evidence('family','family:exclusions','가족 설정','#family',exclusions.join(', ') || '등록한 제외 재료 없음');
  const disliked = family.ingredientList(members.flatMap(m=>m.dislikedIngredients));
  familySource.fields[0].label='알레르기로 제외한 재료';
  if (disliked.length) familySource.fields.push({label:'싫어하는 재료',value:disliked.join(', ')});
  const pantrySources = [
    evidence('pantry','pantry:ingredients','냉장고','#cabinet',stock.ingredients.map(i=>i.name + (i.useBy?' ('+i.useBy+'까지)':'')).join(', ') || '등록한 재료 없음'),
    evidence('pantry','pantry:staples','양념 찬장','#cabinet',stock.staples.join(', ') || '등록한 양념 없음')
  ];
  const describe = recipe => {
    const ingredients = recipe.ingredients.map(i=>i.name);
    const policy = family.assess(recipe, profile, [], questionDislikes);
    const ambiguous = !ingredients.length || freeform || (exclusions.length>0 && (ingredients.some(n=>genericIngredient.test(n)) || policy.checks.some(c=>c.reason==='양념 제품 확인')));
    const availability = pantry.match(recipe, stock);
    return {recipe, policy, ambiguous, availability, due:ingredients.filter(n=>due.includes(pantry.key(n))),
      expired:ingredients.some(n=>expired.has(pantry.key(n)))};
  };
  const wantsHistory=/지난|반응|잘 먹|우리가|우리 집.{0,5}방식|했던/.test(question);
  const stockMode = stockPreference(question);
  const savedOnly = /저장한|저장된|내 레시피/.test(question) && !/(?:저장한|저장된|내)\s*레시피.{0,5}없/.test(question);
  if (recommendation && !named.length && !wantsHistory && !savedOnly) {
    const {menus,readyAlternative} = retrieveMenus(recipes,describe,search,weather,timing,stockMode);
    if (!menus.length) {
      let answer='가족 설정과 재료 기한에 맞는 메뉴를 찾지 못했어요.';
      if (stockMode==='only') answer=stock.ingredients.length || stock.staples.length
        ? '등록된 재료만으로 모든 재료가 갖춰진 메뉴를 찾지 못했어요.'
        : '냉장고와 찬장에 등록된 재료가 없어 집에 있는 것만으로 만들 메뉴를 확인하기 어려워요.';
      return {status:'missing',answer,sources:[...pantrySources,familySource]};
    }
    const sources = [];
    if (stock.ingredients.length || stock.staples.length) sources.push(...pantrySources);
    if (members.length) sources.push(familySource);
    return {menus,sources,readyAlternative,questionDislikes,stockMode};
  }
  let selected;
  if (named.length > 1) return {status:'partial', answer:'저장된 레시피가 여러 개예요. 하나를 골라 물어봐 주세요. '+named.map(r=>r.title).join(', '), sources:[]};
  if (named.length) selected=describe(named[0]);
  else if (recommendation) {
    const choices=recipes.map(describe).filter(c=>c.availability.total && c.availability.configured && !c.availability.missing.length &&
      !c.policy.blocked && !c.policy.disliked.length && !c.ambiguous && !c.expired && (!timing.dueRequired || c.due.length));
    choices.sort((a,b)=>b.due.length-a.due.length || a.recipe.title.localeCompare(b.recipe.title,'ko'));
    selected=choices[0];
    if (!selected) return {status:'missing',answer:'등록한 재료와 가족 설정으로 추천할 수 있는 저장 레시피를 찾지 못했어요.',sources:[...pantrySources,familySource]};
  }
  if (!selected && !recommendation && /냉장고|양념\s*찬장/.test(question) && /뭐|무엇|목록|보여|있는 재료/.test(question) && !wantsRecipe.test(question)) {
    const items = /양념\s*찬장/.test(question) ? [pantrySources[1]] : pantrySources;
    return {status:'found',answer:items.map(s=>s.title+' · '+s.fields[0].value).join('\n'),sources:items};
  }
  if (!selected) return {status:'missing',answer:'질문에 맞는 가족 레시피를 찾지 못했어요. 저장한 요리 이름으로 물어봐 주세요.',sources:[]};

  const {recipe,policy,ambiguous,availability}=selected;
  const names=recipe.ingredients.map(i=>i.name);
  const recipeSource=evidence('recipe',recipe.id,recipe.title,'#recipe?id='+encodeURIComponent(recipe.id),names.join(', ') || '재료 미입력');
  const sources=[recipeSource], lines=[];
  if (wantsRestrictions.test(question) || recommendation) {
    sources.push(familySource);
    if (policy.blocked) {
      const conflicts=[...new Set(policy.conflicts.map(c=>c.allergen))];
      return {status:'found',answer:recipe.title+'에 들어 있는 '+conflicts.join(', ')+' 때문에 가족 설정에 따라 추천에서 제외해요.',sources};
    }
    const excludedHere = questionDislikes.filter(name=>policy.disliked.includes(name));
    if (recommendation && excludedHere.length) return {status:'found',answer:recipe.title+'에 이번 질문에서 빼 달라고 한 재료가 들어 있어요. 해당 재료 · '+excludedHere.join(', '),sources};
    if (recommendation && policy.disliked.length) return {status:'found',answer:recipe.title+'에 가족이 싫어하는 재료가 들어 있어 이번 추천에서 뺐어요. 해당 재료 · '+policy.disliked.join(', '),sources};
    if (ambiguous) return {status:'partial',answer:recipe.title+' 재료 목록에 '+(names.join(', ') || '상세 재료 미입력')+' 항목이 있어요. '+(exclusions.length?exclusions.join(', ')+' 포함 여부는 ':'')+'상세 재료와 제품 표시를 확인해야 해요.',sources};
    if (!recommendation) lines.push('레시피 재료 목록 · '+(names.join(', ')||'미입력')+'. 제외 재료는 실제 제품 표시도 확인해 주세요.');
  }
  if (recommendation || wantsStock.test(question)) {
    sources.push(...pantrySources);
    if (recommendation && selected.expired) return {status:'partial',answer:timing.label+' 요리할 때는 등록된 재료 기한이 지나서 이 메뉴를 추천하기 어려워요.',sources};
    if (recommendation && timing.dueRequired && !selected.due.length) return {status:'missing',answer:'이 레시피에는 '+timing.dueLabel+'까지로 등록한 재료가 없어요.',sources};
    if (!availability.total) return {status:'partial',answer:recipe.title+'의 재료 목록을 먼저 확인해 주세요.',sources};
    if (availability.missing.length) {
      const missing=availability.missing.map(n=>availability.shortages[pantry.key(n)]?n+' ('+availability.shortages[pantry.key(n)]+' 부족)':n);
      lines.push(recipe.title+'에 필요한 다음 재료가 등록되지 않았거나 부족해요. '+missing.join(', '));
    } else {
      if (recommendation) lines.push((selected.due.length?timing.dueLabel+'까지인 '+selected.due.join(', ')+'로 만들 수 있는 메뉴 · ':'추천 메뉴 · ')+recipe.title);
      lines.push(recipe.title+'에 필요한 재료 이름이 모두 등록돼 있어요. 사용할 분량은 따로 확인해 주세요.');
    }
  }
  if (wantsRecipe.test(question)) {
    lines.push(recipe.title+' 재료 · '+(names.join(', ') || '미입력'));
    if (/방식|방법|순서|조리법|어떻게|달랐/.test(question) && recipe.steps.length) {
      const steps=recipe.steps.slice(0,12).join(' ');
      lines.push('레시피에는 “'+steps+'”라고 적혀 있어요.');
      recipeSource.fields.push({label:'조리 단계',value:steps});
    }
  }
  if (wantsHistory) {
    const history=searchHistory(snapshot.entries.data,recipe,now);
    if (history) {
      sources.push(history);
      lines.push(history.date+' '+history.title+' 메모 · '+history.fields.map(f=>f.label+' “'+f.value+'”').join(' / '));
    } else {
      lines.push('이 요리에 관해 남긴 식사 메모는 찾지 못했어요.');
      return {status:'partial',answer:lines.join('\n'),sources};
    }
  }
  return {status:'found',answer:lines.join('\n'),sources};
}

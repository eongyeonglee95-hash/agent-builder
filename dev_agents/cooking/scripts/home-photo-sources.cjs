// Inspect the candidate's bundled recipes with no family data, network or generation.
const path = require('node:path');
const mobile = path.resolve(process.cwd(), 'mobile');
global.window = {};
for (const moduleName of ['data','catalogue','weekend-recipes','public-recipes','family','pantry','recommendations','meal-book','food-photos']) {
  require(path.join(mobile, moduleName + '.js'));
}
const {FoodPhotos, TableRecommendations} = window;
const recipes = [
  ...window.TABLE_CATALOGUE, ...window.TABLE_HOUSE_RECIPES,
  ...window.TABLE_PUBLIC_RECIPES.map(r => ({...r, public:true})), ...window.TABLE_RECIPES
];
// Union of weekday and weekend options. Keep variants distinct until after the photo lookup.
const rows = recipes.filter(r => !r.sample && (!r.public || r.everyday)).map(r => {
  const name = r.dish || r.title;
  const src = FoodPhotos.homeSource(TableRecommendations.dishKey(r), name, FoodPhotos.thumbnail(r,r.photo), r.id) || '';
  const row={id:r.id,name,src};
  if(process.argv.includes('--briefs')){
    row.recipe={ingredients:r.ingredients.map(({name})=>({name})),external:r.external,
      description:r.description,steps:r.external?undefined:r.steps?.map(({text})=>({text}))};
  }
  return row;
});
process.stdout.write(JSON.stringify(rows));

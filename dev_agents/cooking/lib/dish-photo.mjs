import { fileURLToPath } from 'node:url';
import { isGroundTofu, soupPhoto } from './soup-photo.mjs';

// Shared by the main photo brief and the server's square dish generator.
export const dishReference = fileURLToPath(new URL('../mobile/assets/home/egg-rice.jpg',import.meta.url));
export const dishStyle = [
  'Match the first reference for fine speckled warm ivory stoneware, a subtle tan rim, light beige linen and soft warm side light.',
  'Keep the same table setting and oblique camera angle across dishes. Use a deeper matching bowl for soups and noodles.',
  'Replace the food completely with the requested recipe. Do not copy rice, eggs or garnishes unless the recipe calls for them.',
  'Show a generous portion in sharp focus, natural texture and restrained highlights. Keep the entire rim and food visible with a narrow strip of table on both sides.',
  'No text, logos, people or distracting props.'
].join(' ');

export function dishPhotoSpec(name, {course, appearance, matchByName = true} = {}) {
  if (typeof name !== 'string' || !name.trim() || name.length > 120) throw Error('invalid_request');
  if (course !== undefined && !['반찬','국','한끼'].includes(course)) throw Error('invalid_request');
  if (appearance !== undefined && (typeof appearance !== 'string' || appearance.length > 400)) throw Error('invalid_request');

  if (matchByName && !appearance?.trim() && isGroundTofu(name)) return soupPhoto(name,{square:true});

  const prompt = [
    'Create one square editorial photograph of a finished Korean home-cooked dish.',
    'Dish name: '+JSON.stringify(name.trim())+'.',
    course && 'Course: '+course+'.',
    appearance?.trim() ? 'Appearance of the finished food: '+JSON.stringify(appearance.trim())+'.' : '',
    dishStyle
  ].filter(Boolean).join(' ');
  return {reference:dishReference,prompt};
}

// Shared by the production reviewer and the local TD-01 brief.
export const chickenReference = fileURLToPath(new URL('../docs/home-photos/chicken-reference.jpg',import.meta.url));
export const homeTemplate = `Create a portrait food photograph of {{dish}} for a Korean family dinner app. {{appearance}}
{{style}}
Use the second reference only for appetizing textures and the direction of the daylight. Do not copy the chicken or sauce. Serve only the requested dish. Preserve the ingredients and cooking method.
Keep the entire vessel, its rim and the food inside the frame. Show a narrow continuous strip of tabletop beyond both the left and right edges. Fill the vessel generously and show the main ingredient large enough for its texture to be clear on a small phone screen. Never crop either side of the vessel. Use a 3:4 portrait composition, ideally 1200 by 1600 pixels or larger. Center the food slightly above the middle. Leave the top and bottom clear for interface elements. No text, logos, hands, decorations or extra dishes.`;
export function homePhotoBrief(dish, appearance) {
  if (!appearance?.trim() && isGroundTofu(dish)) {
    const {reference,prompt} = soupPhoto(dish);
    return {references:[reference],prompt};
  }
  const fields={dish,appearance,style:dishStyle};
  return {prompt:homeTemplate.replace(/{{(dish|appearance|style)}}/g,(_,key)=>fields[key]),references:[dishReference,chickenReference]};
}

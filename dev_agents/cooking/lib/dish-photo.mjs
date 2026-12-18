import { fileURLToPath } from 'node:url';
import { soupPreset, soupPhoto } from './soup-photo.mjs';

// Shared by the main photo brief and the server's square dish generator.
export const dishReference = fileURLToPath(new URL('../docs/home-photos/chicken-reference.jpg',import.meta.url));
export const dishStyle = [
  'The sole reference is the soy-grilled chicken photograph. Match its low oblique angle, sculpting side light, deep shadows and naturally lit food textures.',
  'Use clean ivory ceramic on a quiet dark tabletop. Choose a deep bowl for soup or noodles. Plate the food generously and deliberately, with the principal ingredients clearly visible.',
  'Use only the ingredients and cooking method of the requested dish. Do not import chicken, glaze, green onion or sesame from the reference unless called for.',
  'Do not copy the cropped plate in the reference. Keep the entire vessel, including its rim and any handles, and all food inside the frame. Leave a narrow strip of visible tabletop on both sides. Focus on the texture of the front ingredients with restrained highlights.',
  'No text, logos, people or distracting props.'
].join(' ');

export function dishPhotoSpec(name, {course, appearance, matchByName = true} = {}) {
  if (typeof name !== 'string' || !name.trim() || name.length > 120) throw Error('invalid_request');
  if (course !== undefined && !['반찬','국','한끼'].includes(course)) throw Error('invalid_request');
  if (appearance !== undefined && (typeof appearance !== 'string' || appearance.length > 400)) throw Error('invalid_request');

  if (matchByName && !appearance?.trim() && soupPreset(name)) return soupPhoto(name,{square:true});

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
export const homeTemplate = `Create a portrait food photograph of {{dish}} for a Korean family dinner app. {{appearance}}
{{style}}
Center the whole plate or bowl and let it fill nearly the full width. Minimize empty space on the plate so the main ingredient reads immediately on a small phone screen. Use a 3:4 portrait composition, ideally 1200 by 1600 pixels or larger. Center the food slightly above the middle. Leave the top and bottom clear for interface elements. No text, logos, hands, decorations or extra dishes.`;
export function homePhotoBrief(dish, appearance) {
  if (!appearance?.trim() && soupPreset(dish)) {
    const {reference,prompt} = soupPhoto(dish);
    return {references:[reference],prompt};
  }
  const fields={dish,appearance,style:dishStyle};
  return {prompt:homeTemplate.replace(/{{(dish|appearance|style)}}/g,(_,key)=>fields[key]),references:[dishReference]};
}

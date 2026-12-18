import { fileURLToPath } from 'node:url';

// Shared by the main photo brief and the server's square dish generator.
export const dishReference = fileURLToPath(new URL('../mobile/assets/home/egg-rice.jpg',import.meta.url));
export const dishStyle = [
  'Match the first reference for fine speckled warm ivory stoneware, a subtle tan rim, light beige linen and soft warm side light.',
  'Keep the same table setting and oblique camera angle across dishes. Use a deeper matching bowl for soups and noodles.',
  'Replace the food completely with the requested recipe. Do not copy rice, eggs or garnishes unless the recipe calls for them.',
  'Show a generous portion in sharp focus, natural texture and restrained highlights. Keep the entire rim and food visible with a narrow strip of table on both sides.',
  'No text, logos, people or distracting props.'
].join(' ');

export function dishPhotoSpec(name, {course, appearance} = {}) {
  if (typeof name !== 'string' || !name.trim() || name.length > 120) throw Error('invalid_request');
  if (course !== undefined && !['반찬','국','한끼'].includes(course)) throw Error('invalid_request');
  if (appearance !== undefined && (typeof appearance !== 'string' || appearance.length > 400)) throw Error('invalid_request');

  const prompt = [
    'Create one square editorial photograph of a finished Korean home-cooked dish.',
    'Dish name: '+JSON.stringify(name.trim())+'.',
    course && 'Course: '+course+'.',
    appearance?.trim() ? 'Appearance of the finished food: '+JSON.stringify(appearance.trim())+'.' : '',
    dishStyle
  ].filter(Boolean).join(' ');
  return {reference:dishReference,prompt};
}

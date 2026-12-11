import { fileURLToPath } from 'node:url';
import photos from '../mobile/food-photos.js';

const surfaces = {apricot:'muted apricot pink #F2DDD3', sage:'pale sage green #DFE7D8', sky:'misty powder blue #DCE6EB'};
const references = {
  반찬:{apricot:'shiitake-beef', sage:'sprout-chives', sky:'kimchi-cabbage'},
  국:{apricot:'seaweed-soup', sage:'doenjang-soup', sky:'tofu-stew'},
  한끼:{apricot:'chicken-rice', sage:'sprout-rice', sky:'egg-rice'}
};

export function dishPhotoSpec(name, {course, appearance} = {}) {
  if (typeof name !== 'string' || !name.trim() || name.length > 120) throw Error('invalid_request');
  if (course !== undefined && (typeof course !== 'string' || !Object.hasOwn(references,course))) throw Error('invalid_request');
  if (appearance !== undefined && (typeof appearance !== 'string' || appearance.length > 400)) throw Error('invalid_request');

  const surface = photos.tableSurface(name);
  const file = course ? references[course][surface] : 'collection';
  const reference = fileURLToPath(new URL('../mobile/assets/tableware/'+file+'.jpg',import.meta.url));
  const framing = course
    ? 'Use the same plate or pot, centered at the same scale as the reference. Replace all of its food with the requested dish.'
    : 'The reference sheet shows side dishes on scalloped ivory plates, soups in two-handled sage pots, and rice or one-dish meals in blue-rimmed bowls. Choose the appropriate vessel. Produce one photo, not a grid.';
  const prompt = [
    'Create one square editorial photograph of a finished Korean home-cooked dish.',
    'Dish name: '+JSON.stringify(name.trim())+'.',
    appearance?.trim() ? 'Appearance of the finished food: '+JSON.stringify(appearance.trim())+'.' : '',
    framing,
    'Use a matte '+surfaces[surface]+' tabletop. Straight overhead, whole vessel visible, soft daylight from the left.',
    'Photograph the food and the vessel as one scene with natural weight, moisture and contact shadows. No cutouts, second dishes, utensils, props, lettering or watermarks.'
  ].filter(Boolean).join(' ');
  return {reference,prompt};
}

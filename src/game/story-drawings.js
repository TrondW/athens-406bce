// The things in the bag, by the painter of the works (life/works-art/bag.js).
import {keepsakes} from '../life/works-art/bag.js';
export const drawings=keepsakes('ring','strigil','foot','knucklebone','ribbon','pot','hydria','coins','wood');
// Scratches on broken pots, by a boy of nine.
const scratch={
  eye:'M18 42C36 22 82 22 102 42M18 42C38 54 82 54 102 42M30 56L92 24M24 64L86 32',
  plank:'M10 50L110 42M12 58L110 50M40 44C36 34 46 26 54 32C60 38 56 44 50 46M48 32C46 22 56 16 62 22M14 70C28 64 38 74 52 68C68 62 78 72 100 64',
  mouth:'M40 34C52 26 68 26 80 34C70 48 50 48 40 34M46 37H74M88 26L98 20M90 36H102M88 46L97 52',
  helmet:'M44 62C36 34 48 20 62 20C78 20 86 34 80 48L70 50V64M80 40H62M44 20C54 6 80 8 90 26',
  wind:'M26 26C44 18 58 34 78 24C90 18 94 30 86 34M22 42C44 34 60 52 90 42M30 58C46 52 62 64 78 57',
  ship:'M22 44C44 56 76 56 98 42L92 34M60 48V16M60 18C76 22 78 36 60 40M34 52L28 62M48 55L43 65M66 56L63 66M80 53L79 63',
  dish:'M32 32C40 50 80 50 88 32ZM60 45V56M48 58H72M50 26C46 20 54 18 50 12M66 26C62 20 70 18 66 12',
  hands:'M56 58C52 46 46 40 38 38L12 34M38 38L24 44M38 38L27 47M42 41L32 49M64 58C68 46 74 40 82 38L108 34M82 38L96 44M82 38L93 47M78 41L88 49',
  oar:'M28 14L82 56M82 56C92 58 98 66 94 70C86 72 80 66 78 60',
  lamp:'M36 46C40 32 72 32 78 42L92 38L82 52C72 60 44 60 36 46M92 34C86 26 96 22 92 12C102 22 100 30 92 34',
};
export const marks=id=>`<svg viewBox="0 0 120 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="${scratch[id]}" fill="none" stroke="#e9d3ae" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export {scratch};

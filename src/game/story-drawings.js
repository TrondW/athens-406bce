// The things in the bag, drawn as an Attic painter might have filled them in:
// clay-red shapes on black glaze with thin lines left in. Our own drawings.
const clay='#d08a55',lit='#e6ab74',ink='#1b1512';
const wrap=(body,box='0 0 200 160')=>`<svg viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const line=(d,w=2,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill=(d,c=clay)=>`<path d="${d}" fill="${c}"/>`;
export const drawings={
  ring:wrap(
    `<ellipse cx="100" cy="94" rx="46" ry="50" fill="none" stroke="${clay}" stroke-width="9"/><ellipse cx="100" cy="94" rx="49" ry="53" fill="none" stroke="${lit}" stroke-width="1.6"/>`+
    fill('M58 44C58 24 142 24 142 44C142 64 58 64 58 44Z',lit)+line('M64 44C64 30 136 30 136 44C136 58 64 58 64 44Z',1.6)+
    // a horse in the bezel
    line('M80 50L83 43C84 38 92 38 100 39C106 39 110 38 113 33L119 32L123 37L118 39L114 44C113 47 114 49 115 52M88 44L85 52M108 45L107 52M80 43C77 45 76 48 77 51M113 33L111 37',2.4)),
  strigil:wrap(
    fill('M30 120C24 114 26 106 34 104L98 74C104 71 110 76 107 82C105 86 102 88 98 90L46 122C40 126 34 124 30 120Z')+
    line('M38 112L96 82',2)+
    fill('M94 78C120 62 142 52 152 34C158 22 172 24 172 36C172 62 134 86 104 90Z',lit)+line('M102 83C130 72 156 54 163 36',2)+line('M112 85C138 76 160 60 168 42',1.4)),
  foot:wrap(
    fill('M30 112C30 100 170 100 170 112L170 120C170 136 30 136 30 120Z')+fill('M30 112C30 124 170 124 170 112C170 100 30 100 30 112Z',lit)+
    fill('M84 108C92 96 92 80 86 62L78 50L92 56L100 46L110 56L122 48L114 62C108 80 108 96 116 108C110 113 90 113 84 108Z')+
    line('M86 62C92 80 92 96 86 107',1.6)+line('M52 112C52 105 148 105 148 112',1.6)+line('M30 121C32 135 168 135 170 121',2)+line('M80 51L92 57L100 47L110 57L121 49',2.4)),
  knucklebone:wrap(
    fill('M58 58C44 60 38 74 46 84C40 94 46 112 60 112C72 122 84 112 96 112C110 114 124 124 138 114C152 114 160 98 152 86C162 76 154 60 142 60C128 48 114 58 100 58C86 58 72 48 58 58Z')+
    line('M66 66C82 76 118 76 134 67',2)+line('M62 104C82 92 120 92 138 106',2)+line('M84 74C80 82 80 88 84 95M118 74C122 82 122 88 118 95',2)+line('M54 82C58 84 60 88 58 94M146 84C142 87 141 91 144 97',1.8)),
  ribbon:wrap(
    `<path d="M24 60C60 30 74 96 108 66C138 40 150 88 180 62L176 78C150 104 134 58 108 84C76 112 60 50 28 78Z" fill="#a8432a"/>`+line('M28 66C62 38 76 102 108 73C138 48 150 94 176 70',1.4,'#e6ab74')+
    `<path d="M24 60L14 96L20 92L24 98L32 76ZM180 62L188 98L181 93L176 99L172 80Z" fill="#8a3420"/>`),
  pot:wrap(
    fill('M78 34C78 28 122 28 122 34C122 40 116 44 114 54C134 62 148 80 146 102C144 122 124 134 116 138L118 146L82 146L84 138C76 134 56 122 54 102C52 80 66 62 86 54C84 44 78 40 78 34Z')+
    line('M121 40C146 36 158 60 144 84',6,lit)+line('M62 86C82 92 118 92 138 86',1.8)+line('M57 98C80 105 120 105 143 98',1.8)+line('M80 35C86 39 114 39 120 35',1.6)),
  hydria:wrap(
    fill('M82 22C82 16 118 16 118 22C118 28 112 30 111 42C136 48 152 64 150 86C148 110 124 126 113 134L118 146L82 146L87 134C76 126 52 110 50 86C48 64 64 48 89 42C88 30 82 28 82 22Z')+
    line('M52 78C34 74 34 92 54 94',6,lit)+line('M148 78C166 74 166 92 146 94',6,lit)+line('M115 24C134 26 134 48 122 52',5,lit)+line('M58 68C82 74 118 74 142 68',1.8)+line('M56 100C80 107 120 107 144 100',1.8)+line('M84 23C90 27 110 27 116 23',1.6)),
  coins:wrap([[72,92,24],[118,98,24],[96,64,23]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.93}" fill="${lit}"/>`+line(`M${x-9} ${y+9}C${x-13} ${y-6} ${x} ${y-14} ${x+9} ${y-7}C${x+13} ${y+1} ${x+7} ${y+10} ${x-2} ${y+11}M${x-5} ${y-2}L${x+1} ${y-4}M${x+4} ${y+3}L${x+9} ${y+2}`,1.7)).join('')),
  wood:wrap([0,1,2,3,4,5].map(i=>`<path d="M${26+i*4} ${58+i*13}C70 ${50+i*14} 120 ${66+i*10} ${176-i*5} ${52+i*13}" fill="none" stroke="${i%2?clay:lit}" stroke-width="9" stroke-linecap="round"/>`).join('')+line('M92 44C84 70 86 104 96 136M104 44C98 72 100 104 108 134',4)),
};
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

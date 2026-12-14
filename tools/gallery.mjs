const captions = {
  street: 'Street of the Tripods',
  damon: 'Damon, the copyist',
  myrto: 'Myrto, the water seller',
  theatre: 'Theatre of Dionysus',
  gateway: 'The gate of the Pandroseion',
  olive: 'The sacred olive',
};
export const names = Object.keys(captions);

export function gallery(includePrevious = false) {
  const pictures = Object.entries(captions);
  if (includePrevious) pictures.push(['previous-street', 'Previous build · Street of the Tripods']);
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Athens · Street-level review</title>
<style>
  * { box-sizing:border-box }
  body { margin:0; color:#ede6d7; background:#111712; font:16px/1.5 system-ui,sans-serif }
  main { width:min(94%,1440px); margin:3vh auto }
  header,nav {display:flex; align-items:center; flex-wrap:wrap; justify-content:space-between; gap:12px}
  h1 {font:400 clamp(25px,3vw,42px)/1.15 Georgia,serif; margin:6px 0}
  p {max-width:64ch; font-size:14px; color:#c6c8bd}
  small {color:#deb776; font-size:11px; letter-spacing:.2em; text-transform:uppercase}
  a {color:inherit;text-decoration:none}
  img {display:block; max-width:100%; margin:10px auto}
  nav {justify-content:flex-start; margin:1em 0;gap:0}
  nav a {border-bottom:2px solid #536058; padding:9px 13px;font-size:14px}
  nav a[aria-current],nav a:hover {color:#f5ce91; border-color:#f5ce91}
  figure {margin:0}
  figcaption {display:flex;justify-content:space-between;gap:1em;color:#cdcec6;font-size:14px}
  figcaption a {color:#f5ce91;text-decoration:underline;text-underline-offset:4px}
</style>
<main>
<header><div><small>Athens &nbsp; / &nbsp; Summer 406 BCE</small><h1>Street-level review</h1></div>
<p>Six game frames captured in Chrome with the interface hidden. Use the arrow keys to step through the views. Select an image for the original PNG.</p></header>
<nav aria-label="Camera views">${pictures.map(([key,label],i)=>`<a href="#${key}">${i===6?'Earlier capture':label.split(',')[0]}</a>`).join('')}</nav>
${pictures.map(([key,label],i)=>`<figure id="${key}">
  <a href="${key}.png"><img src="${key}.png" alt="${label}"></a>
  <figcaption><span>${label}${i===6?' · Archived capture with the HUD visible. Framing and light differ.':''}</span><a href="${key}.png" download>Save PNG</a></figcaption>
</figure>`).join('\n')}
</main>
<script>
const frames = Array.from(document.querySelectorAll('figure'));
const links = document.querySelectorAll('nav a');
function select() {
  const selected = frames.find(item => '#' + item.id === location.hash) || frames[0];
  frames.forEach((item,i) => {
    item.hidden = item !== selected;
    links[i].toggleAttribute('aria-current', item === selected);
  });
  return frames.indexOf(selected);
}
function move(i) {
  history.pushState(null, '', '#' + frames[(i + frames.length) % frames.length].id);
  select();
}
links.forEach((a,i) => a.onclick = e => { e.preventDefault(); move(i); });
window.onpopstate = select;
window.onkeydown = e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') move(select()+1);
  if (e.key === 'ArrowLeft') move(select()-1);
};
select();
</script>
</html>`;
}

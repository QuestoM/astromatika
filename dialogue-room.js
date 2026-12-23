// The door to the talking comics. The shelf opens at once. The reader, the
// post office and the story itself arrive when someone chooses them, with the
// name and the cover of that choice on screen in the meantime.
import { library } from './dialogue-catalog.js';
import { covers, shelf } from './dialogue-shelf.js';
import { address, expectStory, openStory, parseStory, storyReady } from './dialogue-stories.js';
import { loadingScreen } from './loading-screen.js';
import { recoverModule } from './module-recovery.js';

if (globalThis.CSS?.supports('container-type','size') === false)
  import('./dialogue-older.js').then(({measured}) => measured('dialogue.css')).catch(() => {});

const rooms = {};
const arriving = {
  reader:() => import('./dialogue-reader.js'),
  post:() => import('./dialogue-express.js'),
};
const bring = async name => { rooms[name] ??= await arriving[name](); };
const expect = name => { if (!navigator.connection?.saveData) bring(name).catch(() => {}); };

// The academy follows each open page. Only a deliberate turn in this account
// and story can carry a role or automatic page turning with it.
let turn = null;

function destination(parts) {
  const {lang,id} = parseStory(parts);
  if (parts[1] === 'express') return {room:'post',ready:!!rooms.post,
    title:'דואר הקומיקס',art:'crew-pip.webp',open:() => bring('post')};
  if (!id) return null;
  return {room:'reader',ready:!!rooms.reader && storyReady(lang,id),
    title:library.find(book => book.id === id).he,
    art:'dialogue/'+id+'/'+String(covers[id][0]).padStart(2,'0')+'.webp',
    open:() => Promise.all([bring('reader'),openStory(lang,id)])};
}

function mountShelf(root,{lang},parts) {
  const bridge = parts[1] === 'mixed';
  const wrap = document.createElement('article');
  const paint = () => { wrap.innerHTML = shelf(lang,bridge,parts[2]); };
  wrap.className = 'dt dt-library';
  document.title = 'משחוק · קומיקס מדבר';
  root.classList.add('dt-host');
  root.replaceChildren(wrap);
  paint();
  window.AstroVoice.setNarration({id:bridge?'dialogue-bridge':'dialogue-shelf',speaker:'pip'});
  // Reaching for a book is enough to start fetching it.
  const reach = event => {
    const link = event.target.closest?.('[data-book],[data-express]');
    if (link?.dataset.book) { expect('reader'); expectStory(lang,link.dataset.book); }
    else if (link) expect('post');
  };
  for (const type of ['pointerover','pointerdown','focusin']) wrap.addEventListener(type,reach,{passive:true});
  function dispose() {
    window.AstroVoice.stop();
    root.classList.remove('dt-host');
  }
  dispose.refreshProgress = () => {
    // Progress changes what a link says, never which links there are.
    const place = [...wrap.querySelectorAll('a')].indexOf(document.activeElement);
    paint();
    wrap.querySelectorAll('a')[place]?.focus({preventScroll:true});
  };
  return dispose;
}

export function mountComics(root,parts) {
  const previous = turn;
  turn = null;
  const place = destination(parts);
  if (!place) return mountShelf(root,parseStory(parts),parts);
  const enter = () => place.room === 'post' ? rooms.post.mountDispatch(root,parts) :
    rooms.reader.mountReader(root,parts,{previous,turn:next => { turn = next; }});
  if (place.ready) return enter();
  let leave, left = false;
  root.innerHTML = loadingScreen(place);
  place.open().then(() => { if (!left) leave = enter(); }).catch(async error => {
    if (left || await recoverModule() || left) return;
    console.error('Could not open the comic',error);
    root.classList.add('dt-host');
    root.innerHTML = `<article class="dt dt-lost"><img src="./assets/${place.art}" alt=""><h1>${place.title}</h1>
      <p role="alert">הדפים לא הגיעו. בדקי את החיבור ונסי שוב.</p>
      <div><button type="button" data-retry>לנסות שוב</button><a href="${address(parts[0])}">לכל הסיפורים</a></div></article>`;
  });
  function dispose() {
    left = true;
    if (leave) leave();
    else root.classList.remove('dt-host');
  }
  dispose.refreshProgress = () => leave?.refreshProgress?.();
  return dispose;
}

// A visit that starts inside a story can fetch it beside the stylesheet.
const [area,...first] = globalThis.location?.hash.slice(1).split('/') ?? [];
if (area === 'dialogue') destination(first)?.open().catch(() => {});

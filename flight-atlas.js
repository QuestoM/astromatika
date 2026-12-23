// Only catalogue measurements and routes reach the atlas. Account documents stay in the journal.
const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const preferred = {
  thinking: 'math',
  skills: 'morse',
  physics: 'physics',
  astronomy: 'astronomy',
  classroom: 'class-clock',
  english: 'english-vocabulary'
};

export function flightAtlasModel(areas, entries, lastId) {
  const worlds = areas
    .map((area) => {
      const games = entries
        .filter(({ id, t }) => (t.area || (id === 'math' ? 'thinking' : 'skills')) === area.id)
        .map(({ id, t, s, saved }) => {
          const active = !!(s.resume || s.started || s.done || s.journal);
          const done = Math.min(t.total, Math.max(0, Number(s.done) || 0));
          return {
            id,
            title: t.title,
            done,
            total: t.total,
            active,
            resume: !!s.resume,
            label: s.label,
            detail: [s.journal, s.detail].find(text => text && text !== s.label) || '',
            href: (s.resume && t.resumeHref?.(saved)) || t.href
          };
        });
      const rank = (g) =>
        (g.id === lastId && g.active ? 8 : 0) +
        (g.resume ? 4 : 0) +
        (g.active ? 2 : 0) +
        Number(g.id === preferred[area.id]);
      return {
        id: area.id,
        title: area.title,
        games,
        first: games.reduce((best, game, i) => (rank(game) > rank(games[best]) ? i : best), 0)
      };
    })
    .filter((w) => w.games.length);
  const first = worlds.findIndex((w) => w.games.some((g) => g.id === lastId && g.active));
  return { worlds, first: Math.max(0, first) };
}

const options = (items, current) =>
  items
    .map(
      (item, i) =>
        '<option value="' +
        i +
        '"' +
        (i === current ? ' selected' : '') +
        '>' +
        escape(item.title) +
        '</option>'
    )
    .join('');

export function flightAtlas(areas, entries, lastId) {
  const model = flightAtlasModel(areas, entries, lastId);
  if (!model.worlds.length) return '<a href="#log">ליומן הטיסה</a>';
  const world = model.worlds[model.first],
    game = world.games[world.first];
  return (
    '<flight-atlas dir="rtl"><template data-atlas-model>' +
    escape(JSON.stringify(model)) +
    '</template>' +
    '<header class="fa-head"><h1>אטלס המסעות שלי</h1><a href="#log">ליומן הטיסה ←</a></header>' +
    '<div class="fa-body"><div class="fa-stage" role="group" aria-label="מפת העולמות המסתובבת">' +
    '<canvas aria-hidden="true"></canvas><div class="fa-ports"></div><span class="fa-instructions">גררי כדי לסובב את הלוח<span> · המחוג מראה כמה השלמת במשחק שבחרת</span></span>' +
    '<div class="fa-turn" role="group" aria-label="מעבר בין עולמות">' +
    '<button type="button" data-turn="-1" aria-label="לעולם הקודם">›</button>' +
    '<button type="button" data-turn="1" aria-label="לעולם הבא">‹</button></div>' +
    '</div><section class="fa-console" aria-label="ההתקדמות שלי בעולם הנבחר">' +
    '<label class="fa-picker"><span>עולם</span><select data-fa-world>' +
    options(model.worlds, model.first) +
    '</select></label>' +
    '<label class="fa-picker"><span>משחק</span><select data-fa-game>' +
    options(world.games, world.first) +
    '</select></label>' +
    '<div class="fa-evidence"><span>ההתקדמות שלי</span><strong data-fa-measure aria-live="polite" aria-atomic="true">' +
    escape(game.label) +
    '</strong>' +
    '<progress data-fa-meter aria-label="ההתקדמות במשחק" max="' +
    game.total +
    '" value="' +
    game.done +
    '"></progress>' +
    '<p data-fa-detail>' +
    escape(game.detail) +
    '</p></div>' +
    '<a class="fa-launch" data-fa-launch href="' +
    escape(game.href) +
    '">' +
    (game.resume ? 'להמשיך במשחק' : 'לפתוח את המשחק') +
    ' ←</a>' +
    '</section></div></flight-atlas>'
  );
}

if (typeof customElements !== 'undefined' && !customElements.get('flight-atlas')) {
  customElements.define(
    'flight-atlas',
    class extends HTMLElement {
      connectedCallback() {
        if (this.listeners) return;
        const controller = (this.listeners = new AbortController());
        const { worlds, first } = JSON.parse(this.querySelector('template').content.textContent);
        const selected = worlds.map((w) => w.first);
        let worldIndex = first;
        let scene;
        const find = (selector) => this.querySelector(selector);
        const picker = find('[data-fa-world]'),
          gamePicker = find('[data-fa-game]');
        const stage = find('.fa-stage'),
          canvas = find('canvas'),
          ports = find('.fa-ports');
        const progress = () =>
          worlds.map((w, i) => {
            const g = w.games[selected[i]];
            return { done: g.done, total: g.total, active: g.active };
          });
        const markers = worlds.map((w, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.faPort = String(i);
          b.textContent = w.title;
          b.setAttribute('aria-label', 'לבחור בעולם ' + w.title);
          b.setAttribute('aria-pressed', String(i === first));
          ports.append(b);
          return b;
        });
        const update = () => {
          const g = worlds[worldIndex].games[selected[worldIndex]];
          find('[data-fa-measure]').textContent = g.label;
          const meter = find('[data-fa-meter]');
          meter.max = g.total;
          meter.value = g.done;
          meter.setAttribute('aria-valuetext', g.label);
          find('[data-fa-detail]').textContent = g.detail;
          const launch = find('[data-fa-launch]');
          launch.href = g.href;
          launch.textContent = (g.resume ? 'להמשיך במשחק' : 'לפתוח את המשחק') + ' ←';
          for (let i = 0; i < markers.length; i++)
            markers[i].setAttribute('aria-pressed', String(i === worldIndex));
          scene?.select(worldIndex, progress());
        };
        const choose = (i) => {
          worldIndex = (i + worlds.length) % worlds.length;
          picker.value = String(worldIndex);
          gamePicker.innerHTML = options(worlds[worldIndex].games, selected[worldIndex]);
          update();
        };
        const listen = (el, type, fn) =>
          el.addEventListener(type, fn, { signal: controller.signal });
        listen(picker, 'change', () => choose(Number(picker.value)));
        listen(gamePicker, 'change', () => {
          selected[worldIndex] = Number(gamePicker.value);
          update();
        });
        listen(this, 'click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.hasAttribute('data-turn')) choose(worldIndex + Number(b.dataset.turn));
          else if (b.hasAttribute('data-fa-port')) choose(Number(b.dataset.faPort));
        });
        listen(ports, 'keydown', (e) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
          e.preventDefault();
          choose(
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? worlds.length - 1
                : worldIndex + (e.key === 'ArrowLeft' ? 1 : -1)
          );
          markers[worldIndex].focus({ preventScroll: true });
        });
        update();
        import('./flight-atlas-scene.js')
          .then(({ mountAtlasScene }) => {
            if (controller.signal.aborted) return;
            scene = mountAtlasScene(
              stage,
              canvas,
              markers,
              worlds.map((w) => w.id),
              worldIndex,
              progress(),
              choose
            );
          })
          .catch(() => {
            /* Native world/game controls and real progress work without canvas. */
          });
        this.dispose = () => scene?.dispose();
      }
      disconnectedCallback() {
        this.listeners?.abort();
        this.dispose?.();
        this.querySelector('.fa-stage')?.classList.remove('fa-rendered');
        this.querySelector('.fa-ports')?.replaceChildren();
        this.listeners = null;
      }
    }
  );
}

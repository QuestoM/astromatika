// Shared by the academy, standalone math and the brand book. A classic script also runs from file://.
(() => {
  const drawings = {
    map: '<circle cx="12" cy="12" r="6.6"/><ellipse cx="12" cy="12" rx="10.8" ry="3.7" transform="rotate(-30 12 12)"/>',
    search: '<circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6"/>',
    games: '<path d="M8.3 6.5h7.4c2.6 0 3.7 2.2 4.4 5l1 4.8c.4 2-1.7 3.5-3.2 2.1l-3-2.9H9.1l-3 2.9c-1.5 1.4-3.6-.1-3.2-2.1l1-4.8c.7-2.8 1.8-5 4.4-5Z"/><path d="M8.2 9.3v4.2m-2.1-2.1h4.2"/><circle cx="15.4" cy="11.7" r=".65"/><circle cx="17.4" cy="9.8" r=".65"/>',
    log: '<path d="M5 4h13.5v16H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1ZM4 17h14M8 4v13M11 8h4"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
  };
  const icon = (name) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    drawings[name] +
    '</svg>';
  const link = (label, href, track) => ({ label, href, track });
  const button = (label, id) => ({ label, id });

  class AcademyHeader extends HTMLElement {
    connectedCallback() {
      if (this.controller) return;
      const local = this.hasAttribute('app-shell') ? '' : './';
      this.local = local;
      this.setAttribute('role', 'banner');
      this.innerHTML =
        '<div class="ac-bar"><a class="ac-brand" href="' +
        local +
        '#home" aria-label="משחוק, מפת האקדמיה">' +
        '<span class="ac-logo"><img src="./assets/brand.svg?v=2" width="30" height="30" alt=""></span><span>משחוק</span></a>' +
        '<nav class="ac-nav" aria-label="ניווט באקדמיה"><a href="' +
        local +
        '#home" data-nav="home" aria-label="מפת האקדמיה">' +
        icon('map') +
        '<span class="ac-wide">מפת האקדמיה</span><span class="ac-short">מפה</span></a>' +
        '<a href="' +
        local +
        '#games" data-nav="games" aria-label="חיפוש משחק">' +
        icon('search') + '<span class="ac-wide">חיפוש משחק</span><span class="ac-short">חיפוש</span></a>' +
        '<a href="' + local +
        '#log" data-nav="log" aria-label="יומן הטיסה">' +
        icon('log') +
        '<span class="ac-wide">יומן הטיסה</span><span class="ac-short">יומן</span></a></nav>' +
        '<academy-voice></academy-voice><button type="button" class="ac-account" aria-label="החשבון במשחוק"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="3.7"/><path d="M4 21c0-5 3.5-8 8-8s8 3 8 8"/></svg><span>חשבון</span></button>' +
        '<div class="ac-tools"><button class="ac-trigger" type="button" aria-expanded="false" aria-controls="ac-tools-panel" aria-label="כלים ופעולות">' +
        '<img src="./assets/pilot.svg" width="27" height="27" alt=""><span class="ac-wide">כלים</span>' +
        icon('down') +
        '</button>' +
        '<nav class="ac-menu" id="ac-tools-panel" aria-label="פעולות נוספות" hidden><h2></h2><div class="ac-game-actions"></div><div class="ac-common-actions"></div></nav></div></div>';
      this.trigger = this.querySelector('.ac-trigger');
      this.menu = this.querySelector('.ac-menu');
      this.controller = new AbortController();
      const options = { signal: this.controller.signal };
      const account = this.querySelector('.ac-account');
      const updateAccount = () => {
        const user = window.AstroAccounts?.status().user;
        account.querySelector('span').textContent = user?.name || 'חשבון';
        account.setAttribute(
          'aria-label',
          user ? 'החשבון של ' + user.name : 'החשבון במשחוק, כניסה או הרשמה',
        );
        account.title = account.getAttribute('aria-label');
      };
      updateAccount();
      account.addEventListener(
        'click',
        async () => {
          const accounts = window.AstroAccounts;
          if (!accounts) return;
          if (location.protocol === 'file:') {
            location.assign(accounts.cloudOrigin + '/?account=1');
            return;
          }
          try {
            await accounts.open();
          } catch {
            window.alert('מסך החשבון לא נטען. בדקי את החיבור ונסי שוב.');
          }
        },
        options,
      );
      window.addEventListener('academy-account-changed', updateAccount, options);
      this.trigger.addEventListener('click', () => this.toggle(this.menu.hidden), options);
      this.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape' && !this.menu.hidden) {
            event.preventDefault();
            event.stopPropagation();
            this.close(true);
          } else if (event.key === 'ArrowDown' && event.target === this.trigger) {
            event.preventDefault();
            this.toggle(true);
            this.menu.querySelector('a,button')?.focus();
          } else if (
            !this.menu.hidden &&
            this.menu.contains(event.target) &&
            ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
          ) {
            event.preventDefault();
            const entries = [...this.menu.querySelectorAll('a,button')],
              i = entries.indexOf(event.target);
            const target =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? entries.length - 1
                  : (i + (event.key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length;
            entries[target]?.focus();
          }
        },
        options,
      );
      this.addEventListener(
        'click',
        (event) => {
          // Return focus before opening the target dialog so that closing it restores a visible control.
          if (this.menu.contains(event.target.closest('a,button'))) this.close(true);
        },
        { ...options, capture: true },
      );
      this.addEventListener(
        'focusout',
        (event) => {
          if (event.relatedTarget && !this.contains(event.relatedTarget)) this.close(false);
        },
        options,
      );
      document.addEventListener(
        'pointerdown',
        (event) => {
          if (!this.contains(event.target)) this.close(false);
        },
        options,
      );
      window.addEventListener('pagehide', () => this.close(false), options);
      this.menu.addEventListener(
        'click',
        (event) => {
          const item = event.target.closest('[data-game-action]');
          if (item) this.gameActions?.[Number(item.dataset.gameAction)]?.run();
        },
        options,
      );
      this.setContext(this.getAttribute('context') || 'home');
    }
    setGameActions(actions) {
      const valid = Array.isArray(actions)
        ? actions.filter((a) => typeof a?.label === 'string' && typeof a.run === 'function')
        : [];
      const same =
        valid.length === this.gameActions.length &&
        valid.every((a, i) => a.label === this.gameActions[i].label);
      this.gameActions = valid;
      if (same) return;
      const container = this.menu.querySelector('.ac-game-actions');
      if (container.contains(document.activeElement)) this.close(true);
      container.replaceChildren(
        ...valid.map((action, i) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.dataset.gameAction = String(i);
          item.textContent = action.label;
          return item;
        }),
      );
    }
    disconnectedCallback() {
      this.controller?.abort();
      this.controller = null;
    }
    toggle(open) {
      const preference = this.menu.querySelector('#crew-visits');
      if (open && preference && globalThis.AstroCrew)
        preference.setAttribute('aria-checked', String(!globalThis.AstroCrew.quietMode()));
      const follow = this.menu.querySelector('#voice-follow');
      if (open && follow) follow.setAttribute('aria-checked', String(window.AstroVoice.follow && !window.AstroVoice.muted));
      this.menu.hidden = !open;
      this.trigger.setAttribute('aria-expanded', String(open));
    }
    close(focusTrigger) {
      if (this.menu.hidden) return;
      if (focusTrigger) this.trigger.focus({ preventScroll: true });
      this.toggle(false);
    }
    setContext(context, resume) {
      this.close(false);
      this.dataset.context = context;
      this.gameActions = [];
      this.menu.querySelector('.ac-game-actions').replaceChildren();
      for (const anchor of this.querySelectorAll('[data-nav]')) {
        if (anchor.dataset.nav === context) anchor.setAttribute('aria-current', 'page');
        else anchor.removeAttribute('aria-current');
      }
      const journal = link('יומן הטיסה',this.local+'#log');
      const skills = link('מפת תכנות ותקשורת', this.local + '#area/skills');
      const morse = link('תחנת הקשר · מורס', this.local + '#morse', 'morse');
      const typing = link('תא הטייס · הקלדה', this.local + '#typing', 'typing');
      let title = 'כלי האקדמיה',
        actions = [];
      if (context === 'math') {
        title = 'כלי המתמטיקה';
        actions = [
          link('משחקי מתמטיקה', './#home/math/math'),
          button('האתגר היומי במתמטיקה', 'daily'),
          button('ההישגים שלי', 'badges'),
          button('סימולציה', 'exam'),
          button('יומן המתמטיקה', 'math-pilot'),
        ];
      } else if (['thinking', 'analogies', 'context', 'logic', 'mind', 'expedition'].includes(context)) {
        title = 'כלי החקר של קפלר';
        actions = [
          link('חידות והיגיון', this.local + '#home/thinking'),
          link('יומן הטיסה', this.local + '#log'),
        ];
        if (context !== 'expedition')
          actions.unshift(link('מסע משולב · 20 חידות', this.local + '#expedition', 'expedition'));
      } else if (['five','times','quant'].includes(context)) {
        title = 'כלי המתמטיקה';
        actions = [link('משחקי מתמטיקה',this.local+'#home/math/'+context),journal];
      } else if (context === 'physics' || context === 'astronomy') {
        title = context === 'physics' ? 'כלי המעבדה' : 'כלי המצפה';
        actions = [link('יומן הטיסה', this.local + '#log')];
      } else if (context === 'english' || context.startsWith('english-') || context === 'dialogue') {
        title = 'כלי השפות של פיפ';
        actions = [
          link('מפת השפות', this.local + '#area/english'),
          link('קומיקס מדבר באנגלית', this.local + '#dialogue/en'),
          link('קומיקס מדבר באיטלקית', this.local + '#dialogue/it'),
          link('יומן הטיסה', this.local + '#log'),
        ];
      } else if (context === 'classroom' || context === 'market' || context.startsWith('class-')) {
        title = 'הכלים של לומה';
        actions = [link('חיי היום־יום', this.local + '#area/classroom'), link('יומן הטיסה', this.local + '#log')];
      } else if (context === 'skills') {
        title = 'תכנות ותקשורת';
        actions = [link('הרובוט של רוני',this.local+'#rover','rover'),morse,typing];
      } else if (context === 'rover' || context === 'morse' || context === 'typing') {
        title = context==='rover'?'הרובוט של רוני':context === 'morse' ? 'תחנת הקשר' : 'תא הטייס';
        actions = [link('ההתקדמות שלי', this.local + '#log'), skills];
      } else if (context === 'book') {
        title = 'ספר המותג';
        actions = [
          link('מסמך המקור', './BRAND_BOOK.md'),
          link(
            'אפיון הלמידה',
            './LEARNING_DESIGN.md',
          ),
        ];
      } else {
        actions = [link('דרכון התגליות',this.local+'#passport'), link('דף להורים',this.local+'#parents')];
        if (!['home','log','passport','games','parents'].includes(context)) actions.unshift(journal);
      }
      if (resume && ['home', 'log', 'skills'].includes(context)) {
        const rest = actions.filter((a) => a.href !== resume.href);
        actions = [resume, ...rest];
      }
      if (globalThis.AstroCrew && ['home', 'log'].includes(context))
        actions.push(button('בדיחות וביקורי אורחים', 'crew-visits'));
      if (context !== 'comics') {
        let bookmark;
        try { bookmark = JSON.parse(sessionStorage.getItem('mishchuk.bookmark')); } catch {}
        const valid = bookmark && bookmark.scope === window.AstroAccounts?.scope() &&
          /^#comics\/(nitza|kepler|lyra|pip|luma|roni)\/([1-9]|[1-4]\d|50)$/.test(bookmark.href);
        actions.unshift(link(valid ? 'לחזור לעמוד בקומיקס' : 'ספריית הקומיקס', this.local + (valid ? bookmark.href : '#comics')));
      }
      actions.push(link('יומן הכוכבים שלי', this.local + '#log/stars'));
      actions.push(button('ליווי קולי · הקראת כל מסך חדש', 'voice-follow'));
      this.menu.querySelector('h2').textContent = title;
      const menuItems = this.menu.querySelector('.ac-common-actions');
      menuItems.replaceChildren(
        ...actions.map((action) => {
          const entry = document.createElement(action.href ? 'a' : 'button');
          if (action.href) entry.href = action.href;
          else {
            entry.type = 'button';
            entry.id = action.id;
          }
          if (action.track) entry.dataset.track = action.track;
          entry.textContent = action.label;
          if (action.id === 'voice-follow') {
            entry.setAttribute('role', 'switch');
            entry.setAttribute('aria-checked', String(window.AstroVoice.follow && !window.AstroVoice.muted));
            entry.addEventListener('click', () => {
              window.AstroVoice.setFollow(!window.AstroVoice.follow || window.AstroVoice.muted);
              entry.setAttribute('aria-checked', String(window.AstroVoice.follow && !window.AstroVoice.muted));
            });
          }
          if (action.id === 'crew-visits') {
            entry.setAttribute('role', 'switch');
            entry.setAttribute('aria-label', action.label);
            entry.setAttribute('aria-checked', String(!globalThis.AstroCrew.quietMode()));
            entry.addEventListener('click', () => {
              const quiet = globalThis.AstroCrew.quietMode(!globalThis.AstroCrew.quietMode());
              entry.setAttribute('aria-checked', String(!quiet));
            });
          }
          if (action.id === 'math-pilot') {
            entry.setAttribute('data-pilot', '');
            const xp = document.createElement('bdi');
            xp.id = 'xp';
            xp.dir = 'ltr';
            xp.textContent = '0 XP';
            entry.append(xp);
          }
          return entry;
        }),
      );
    }
  }
  customElements.define('academy-header', AcademyHeader);
})();

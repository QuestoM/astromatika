// The player owns the clock. Only map a cue when the buttons are in the same
// order as its script. Data indices sometimes encode the answer before shuffle.
(() => {
  'use strict';
  const question = '.rq-play .rq-answer-grid > button.rq-choice[data-choice]';
  const routes = [
    [/^quiz-([a-z0-9-]+)$/, '.kn-room[data-kn-id="$1"][data-stage="quiz"] button[data-kn="answer"]'],
    [/^knowledge-first-(?:time|case)-(try|check)$/, '.kn-room[data-stage="first-$1"] button[data-kn="demo-pick"]'],
    [/^(time-[a-z-]+)-next$/, '.kn-room[data-kn-id="$1"][data-stage="order"] button[data-kn="answer"]:enabled'],
    [/^(time-[a-z-]+)$/, '.kn-room[data-kn-id="$1"][data-stage="order"] button[data-kn="answer"]'],
    [/^(case-[a-z-]+)-remaining-[012]$/, '.kn-room[data-kn-id="$1"][data-stage="investigate"] button[data-kn="answer"]:enabled'],
    [/^(case-[a-z-]+)-interpret$/, '.kn-room[data-kn-id="$1"][data-stage="interpret"] button[data-kn="answer"]'],
    [/^(case-[a-z]+)$/, '.kn-room[data-kn-id="$1"][data-stage="investigate"] button[data-kn="answer"]'],
    [/^comic-(?:kepler|lyra|nitza|roni|luma|pip)-\d+-pick$/, '.cb-reader[data-stage="read"] .cb-actions > button:is([data-cb="a"],[data-cb="b"])'],
    [/^(?:physics|astronomy)-[a-z-]+-predict-\d+$/, '.sc-app[data-phase="predict"] .sc-actions button[data-sc="answer"]'],
    [/^physics-observe-[a-z-]+-(?:question|clue)$/, '.sc-app[data-phase="lesson-reading"] .sc-actions button[data-sc="reading-answer"]'],
    [/^field-[a-z-]+-(?:question|clue)$/, '.sc-app[data-phase="lesson-check"] .sc-actions button[data-sc="lesson-answer"]'],
    [/^fieldcase-[a-z-]+-ask$/, '.sc-fieldbook .sc-visible button[data-sc="case-answer"]'],
    [/^research-(?:logic|english-words|english-radio|class-clock|class-measure)-[a-z0-9-]+$/, question],
    [/^research\/[^/]+\/[^/]+\/choose\//, '.rq-actions button:is([data-rq="inquiry-reason"],[data-rq="inquiry-transfer"])'],
    [/^research\/[^/]+\/[^/]+\/unit-map\//, '.rq-visible button[data-rq^="unit-open-"]'],
    [/^research\/[^/]+\/[^/]+\/[^/]+\//, question],
    [/^research-(?:topics-(?:kepler|pip|luma)|expedition-routes)\//, '.rq-topic-list > button.rq-topic'],
    [/^unit-(?:kilo|litre|small|density|tools)-(?:guide|try-\d+)$/, '.rq-visible button[data-rq^="unit-answer-"]'],
    [/^five-(?:first|hello)-[a-z-]+-(?:\d+|free|race)-try$/, '.fl-orient-options > button[data-five-orientation-choice]'],
    [/^(five-transfer-[a-z-]+-\d+-\d+)$/, '.ft-page[data-transfer-id="$1"] .ft-options > button[data-ft="pick"]'],
    [/^five-question-[a-z0-9-]+-(?:equation|operation)$/, '.fl-options > button[data-five-option]'],
    [/^feelings-observe-([a-z-]+)$/, '.fl-room[data-fl-case="$1"][data-fl-stage="observe"] .fl-answers > button[data-fl="observation"]'],
    [/^feelings-lens-([a-z-]+)$/, '.fl-room[data-fl-case="$1"][data-fl-stage="lens"] .fl-answers > button[data-fl="lens"]'],
    [/^feelings-respond-([a-z-]+)$/, '.fl-room[data-fl-case="$1"][data-fl-stage="respond"] .fl-answers > button[data-fl="response"]'],
    [/^feelings-emotion$/, '.fl-room[data-fl-stage="emotion"] .fl-feelings > button[data-fl="feeling"]'],
    [/^(mid-[a-z-]+)-scene$/, '.mdt-room[data-kn-id="$1"][data-mdt-stage="scene"] button[data-mdt-choice]'],
    [/^middot-duo-((?:radio|odd)-(?:first|second))(?:-[23])?$/, '.duo-room[data-duo-cue="$1"] button[data-duo-pick]'],
    [/^morse-pick-pair-\d+$/, '.ms-pair > button[data-m="pick"]'],
    [/^morse-pick-(?:durations|spacing|letters-rx)$/, '.mi-answers > button.mi-choice[data-value]'],
    [/^mind-round-[a-z]+-\d+-\d+-/, '.mc-play .mc-answers:not(.mc-solution) > .mc-option[data-answer]'],
    [/^mind-mini-[a-z]+-\d+-\d+-(?:try|retry)$/, '.mc-mini .mc-answers > .mc-option[data-pick]'],
    [/^math-question-\d+-math-(?:sequence|operation|machine|path|field|retry)$/, 'dialog[open] .flight-options > button.flight-option[data-choice]'],
    [/^(?:vocabulary-[^/]+\/\d+\/prompt|city-pip-[a-z -]+)$/i, '.vw-choices > button[data-answer]']
  ];

  let active;
  const monitor = new MutationObserver(clear);
  const changes = {
    childList:true, attributes:true,
    attributeFilter:['hidden','inert','aria-hidden','disabled','open','data-stage','data-phase','data-fl-stage',
      'data-ft-phase','data-five-stage','data-five-orientation','data-duo-stage','data-mdt-stage','data-view','data-pane']
  };
  function clear() {
    monitor.disconnect();
    if (!active) return;
    active.removeAttribute('data-spoken-choice');
    active = null;
  }
  function visible(button) {
    if (button.closest('[hidden],[inert],[aria-hidden="true"]') ||
        button.checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true}) === false) return false;
    const {width,height,left,top,right,bottom} = button.getBoundingClientRect();
    if (!width || !height || left < -1 || top < -1 || right > window.innerWidth + 1 || bottom > window.innerHeight + 1) return false;
    const hit = document.elementFromPoint(left + width/2, top + height/2);
    return button.contains(hit);
  }
  function mark(index, count, id) {
    clear();
    if (typeof id !== 'string' || !Number.isInteger(index) || !Number.isInteger(count) ||
        count < 2 || index < 0 || index >= count) return;
    const route = routes.find(([pattern]) => pattern.test(id));
    if (!route) return;
    const [pattern, template] = route;
    const selector = template.includes('$1') ? id.replace(pattern, template) : template;
    const options = Array.from(document.querySelectorAll(selector));
    if (options.length !== count) return;
    // Measurement copies are excluded by the selectors. Never join two groups
    // or highlight a subset of a paginated exercise, even if counts happen to fit.
    const groupOf = button => button.closest('.rq-visible,.sc-visible') || button.parentElement;
    const group = groupOf(options[0]);
    if (!group || !options.every(button => groupOf(button) === group && visible(button))) return;
    const panel = group.closest('.kn-paper,.rq-play,.sc-panel');
    if (panel?.querySelector('.kn-page-nav:not([hidden]),.sc-pages:not([hidden]),.rq-choice-pages:not([hidden])')) return;

    active = options[index];
    active.setAttribute('data-spoken-choice', '');
    // Observe just the answers and their containers, not an animating game.
    // Also clear if an ancestor is replaced, e.g. the next question in place.
    monitor.observe(group, {...changes,subtree:true,characterData:true});
    for (let node = group.parentElement; node; node = node.parentElement) monitor.observe(node, changes);
  }
  window.addEventListener('resize', clear);
  window.addEventListener('hashchange', clear);
  window.addEventListener('pagehide', clear);
  document.addEventListener('visibilitychange', clear);
  window.AstroChoiceCursor = Object.freeze({mark, clear});
})();

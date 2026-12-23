// The release puts this after a short list of lobby lines. It brings the other
// recordings' texts and addresses beside the first screen, so thousands of
// lines never hold back the first paint. The source tree loads voice-lines.js
// in full and has nothing to wait for.
(() => {
  const address = './voice-registry.json';
  const attempt = async () => {
    const response = await fetch(address, { priority: 'low' });
    if (!response.ok) throw new Error('voice registry');
    const { backup, lines } = await response.json();
    for (const line of Object.values(lines))
      if (backup && line.src && !line.backupSrc) line.backupSrc = backup + /assets\/[^?]+/.exec(line.src)[0];
    window.AstroVoiceLines = Object.freeze(lines);
  };
  const pause = time => new Promise(resolve => setTimeout(resolve, time));
  const arrived = () => true, missing = () => false;
  let library = attempt()
    .catch(() => pause(1500).then(attempt))
    .catch(() => pause(6000).then(attempt))
    .then(arrived, missing);
  // Narration may start a little late. A game waits only for a moment.
  window.AstroVoiceReady = Promise.race([library, pause(8000)]);
  window.AstroVoiceGrace = Promise.race([library, pause(1800)]);
  // The listen button waits as long as it takes. A list that did not arrive is asked for once more
  // on each press. The answer says whether the list is here.
  window.AstroVoiceList = () => library = library.then(here => here || attempt().then(arrived, missing));
})();

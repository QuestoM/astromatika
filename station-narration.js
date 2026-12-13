import { stationVoiceLines, morsePairIds } from './station-voice-lines.js';

export function stationLine(id, speaker, auto = true) {
  return { id, text: stationVoiceLines[id], speaker, auto };
}
export const quietMorse = { id: 'morse-signal', text: '', speaker: 'roni', silent: true };

export function morseFoundationVoice({ screen, mode, helpOpen, sending, phase }) {
  if (mode === 'playing' || sending) return quietMorse;
  if (helpOpen) return stationLine('morse-tools', 'roni');
  if (screen === 'welcome') return stationLine('morse-welcome', 'roni');
  if (screen === 'checkpoint') return stationLine('morse-checkpoint', 'roni');
  if (screen === 'finished') return stationLine('morse-foundation-done', 'roni');
  if (mode === 'error') return stationLine('morse-practice', 'roni', false);
  // Only an explicit tap may read the visible untimed buttons. Timed
  // reproduction, a playing signal and free recall always keep priority.
  if (mode === 'answer') {
    const id = 'morse-pick-' + phase.id;
    return phase.kind === 'receive' && stationVoiceLines[id] ? stationLine(id,'roni',false) : quietMorse;
  }
  const prompt = phase.kind === 'receive' ? 'receive' : phase.kind === 'echo' ? 'echo' : 'foundation-send';
  return stationLine('morse-' + prompt, 'roni', false);
}

export function morseCourseVoice({ page, tool, kind, checking, feedback, signal, choices }) {
  if (signal || page === 'foundation') return quietMorse;
  if (tool === 'alphabet') return stationLine('morse-atlas', 'roni');
  if (tool) return stationLine(tool === 'guide' ? 'morse-rhythm' : 'morse-tools', 'roni');
  if (page === 'intro') return stationLine(checking ? 'morse-check' : 'morse-ready', 'roni');
  if (page === 'result') return stationLine('morse-done', 'roni');
  if (page === 'task') {
    if (feedback) return stationLine(feedback.correct ? 'morse-checkpoint' : 'morse-practice', 'roni', false);
    if (kind === 'choice' && choices) {
      const id = morsePairIds.get(choices);
      return id ? stationLine(id,'roni',false) : quietMorse;
    }
    const prompt = { model: 'model', echo: 'echo', choice: 'receive', rx: 'receive', tx: 'send', mix: 'send' }[kind];
    return stationLine('morse-' + prompt, 'roni', false);
  }
  return stationLine('morse-' + page, 'roni');
}

export function typingVoice({ page, screen, stage, mode }) {
  if (page === 'guide' || page === 'details') return stationLine('typing-ready-' + stage, 'roni');
  if (page === 'stations' || page === 'map') return stationLine('typing-' + page, 'roni');
  if (page === 'tools') return stationLine('typing-tools', 'roni');
  if (screen === 'active') return stationLine(mode === 'check' ? 'typing-check' : 'typing-practice', 'roni', false);
  if (screen === 'ready') return stationLine('typing-ready-' + stage, 'roni');
  return stationLine(screen === 'paused' ? 'typing-pause' : 'typing-result', 'roni');
}

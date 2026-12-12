import { stationVoiceLines } from './station-voice-lines.js';

export function stationLine(id, speaker, auto = true) {
  return { id, text: stationVoiceLines[id], speaker, auto };
}
export const quietMorse = { id: 'morse-signal', text: '', speaker: 'roni', silent: true };

export function morseFoundationVoice({ screen, mode, helpOpen, sending, phase }) {
  if (mode === 'playing' || sending) return quietMorse;
  if (helpOpen) return stationLine('morse-tools', 'roni', false);
  if (screen === 'welcome') return stationLine('morse-welcome', 'roni');
  if (screen === 'checkpoint') return stationLine('morse-checkpoint', 'roni');
  if (screen === 'finished') return stationLine('morse-foundation-done', 'roni');
  if (mode === 'error') return stationLine('morse-practice', 'roni', false);
  // After a signal, preserve quiet while the child recalls its rhythm.
  if (mode === 'answer') return quietMorse;
  const prompt = phase.kind === 'receive' ? 'receive' : phase.kind === 'echo' ? 'echo' : 'foundation-send';
  return stationLine('morse-' + prompt, 'roni', false);
}

export function morseCourseVoice({ page, tool, kind, checking, feedback, signal }) {
  if (signal || page === 'foundation') return quietMorse;
  if (tool === 'alphabet') return stationLine('morse-atlas', 'roni', false);
  if (tool) return stationLine(tool === 'guide' ? 'morse-rhythm' : 'morse-tools', 'roni', false);
  if (page === 'intro') return stationLine(checking ? 'morse-check' : 'morse-ready', 'roni');
  if (page === 'result') return stationLine('morse-done', 'roni');
  if (page === 'task') {
    if (feedback) return stationLine(feedback.correct ? 'morse-checkpoint' : 'morse-practice', 'roni', false);
    const prompt = { model: 'model', echo: 'echo', choice: 'receive', rx: 'receive', tx: 'send', mix: 'send' }[kind];
    return stationLine('morse-' + prompt, 'roni', false);
  }
  return stationLine('morse-' + page, 'roni');
}

export function typingVoice({ page, screen, stage, mode }) {
  if (page === 'guide' || page === 'details') return stationLine('typing-ready-' + stage, 'roni', false);
  if (page === 'stations' || page === 'map') return stationLine('typing-' + page, 'roni');
  if (page === 'tools') return stationLine('typing-tools', 'roni', false);
  if (screen === 'active') return stationLine(mode === 'check' ? 'typing-check' : 'typing-practice', 'roni', false);
  if (screen === 'ready') return stationLine('typing-ready-' + stage, 'roni');
  return stationLine(screen === 'paused' ? 'typing-pause' : 'typing-result', 'roni');
}

import '../hebrew-speech.js';

// Production directions are in English. Only the line itself belongs in the
// caption, text search, and accessibility tree. Do not synthesize private text.
export const voiceProfiles = {
  kepler: ['l7Q9rbdCC6j3J5dNlOOg','thoughtfully','An inquisitive owl professor with a little dry humor. Clear Israeli Hebrew. Give the listener a beat to form an idea before the next instruction.'],
  roni: ['MEuFCMd6dNJqQaLoEa8r','brightly','A friendly radio engineer speaking directly to a young pilot. Crisp, conversational Israeli Hebrew, with space between instructions.'],
  nitza: ['s0T0DT6EAPeX57MQpn3I','curious','A playful otter scientist. Natural Israeli Hebrew with an inviting lift on questions. Slow down just a little for measurements.'],
  lyra: ['Tbj9UQjXon5RB9MPEyc2','softly','A stargazer sharing a discovery with one listener. Warm, clear Israeli Hebrew, gentle wonder, never a whisper.'],
  luma: ['PhPWomYAknMwwIN7FAh0','warmly','A patient storyteller with a notebook. Calm Israeli Hebrew, taking care with quantities and offering choices with even emphasis.'],
  pip: ['PBHwEnXdzx0yfhIO2UCH','cheerfully','A witty young fox pilot. Friendly, conversational Israeli Hebrew in the instructions. Switch naturally to clear English for the English lines.'],
};

export function recordingPlan({speaker,text}, direction) {
  if (!Object.hasOwn(voiceProfiles,speaker) || !text?.trim()) throw new Error('Missing guide voice or script');
  const [voice_id, delivery, description] = voiceProfiles[speaker];
  const tag = direction || delivery;
  if (!/^[a-z ]+$/i.test(tag)) throw new Error('Supply a short English delivery cue');
  // Creative TTS speaks prose literally. Never prepend the character biography.
  return {description, synthesis:{model_id:'eleven_v4',voice_id,prompt:'['+tag+'] '+globalThis.AstroHebrewSpeech(text)}};
}

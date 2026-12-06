import { parseArgs } from 'node:util';
import { controlLabel, scenario, scienceChoiceOrder } from '../science-engine.js';
import { science } from '../science-tracks.js';
import { scienceVoice } from '../science-narration.js';

const usage = 'node scripts/science-question-inventory.mjs [--area physics|astronomy] [--station ID] [--json]';
const kinds = { prediction: 'תחזית', mystery: 'תעלומה', transfer: 'יישום בהקשר חדש' };

function reviewQuestion(area, scene, index) {
  const { challenge, a, b } = scenario(scene, { index });
  const spoken = scienceVoice({ area, scene, run: { index, phase: 'predict' } });
  const order = scienceChoiceOrder(challenge);
  const choices = order.map(i => challenge.choices[i]);
  const answerPosition = order.indexOf(challenge.answer) + 1;
  if (order.length !== challenge.choices.length || new Set(order).size !== order.length ||
      choices.some(choice => typeof choice !== 'string' || !choice.trim()) || !answerPosition) {
    throw new Error(`Invalid choices or answer in ${spoken.id}`);
  }
  return {
    id: spoken.id, index, kind: challenge.kind ?? 'prediction',
    task: challenge.task,
    settings: scene.controls.map(control => ({
      id: control.id, label: control.label,
      a: { value: a[control.id], display: controlLabel(control, a[control.id]) },
      b: { value: b[control.id], display: controlLabel(control, b[control.id]) },
    })),
    readingA: scene.readout(a, scene.duration),
    readingB: scene.readout(b, scene.duration),
    ...(challenge.kind === 'mystery' ? { referenceLabel: challenge.referenceLabel, observation: challenge.observation } : {}),
    question: challenge.predict, spokenQuestion: spoken.text,
    choices, answerPosition,
    hint: challenge.hint,
    explanation: challenge.why,
  };
}

async function inventory({ area, station }) {
  const stations = [];
  for (const [areaId, track] of Object.entries(science)) {
    if (area !== undefined && area !== areaId) continue;
    const scenes = await track.load();
    const byId = new Map(scenes.map(scene => [scene.id, scene]));
    for (const group of track.groups) {
      for (const id of group.ids) {
        const scene = byId.get(id);
        if (!scene) throw new Error(`Missing or repeated station in the map: ${areaId}/${id}`);
        byId.delete(id);
        if (station !== undefined && station !== id) continue;
        stations.push({
          area: areaId, group: group.name, id, title: scene.title,
          modelNote: scene.modelNote, source: scene.fact.url,
          questions: scene.challenges.map((_, index) => reviewQuestion(areaId, scene, index)),
        });
      }
    }
    if (byId.size) throw new Error(`Stations missing from the map of ${areaId}: ${[...byId.keys()].join(', ')}`);
  }
  if (!stations.length) throw new Error('No station matches the selected area and station ID.');
  return { count: stations.reduce((sum, scene) => sum + scene.questions.length, 0), stations };
}

function markdown({ count, stations }) {
  const lines = ['# שאלות החיזוי במעבדה ובמצפה', '', `${count} שאלות · ${stations.length} תחנות`, ''];
  for (const station of stations) {
    lines.push(`## ${station.title} · ${station.group}`, '', station.modelNote, '', `[מקור מדעי](${station.source})`, '');
    for (const q of station.questions) {
      lines.push(`### ${kinds[q.kind] ?? q.kind} · \`${q.id}\``, '', `**המשימה** — ${q.task}`, '',
        '**תנאי המכשיר**', '', ...q.settings.map(setting =>
          `- ${setting.label} — א׳ ${setting.a.display} · ב׳ ${setting.b.display}`),
        '', `**המד בסוף א׳** — ${q.readingA}`, '', `**המד בסוף ב׳** — ${q.readingB}`, '');
      if (q.observation) {
        lines.push(`**ייחוס לתעלומה** — ${q.referenceLabel}`, '', `**המדידה שמופיעה בתעלומה** — ${q.observation}`, '');
      }
      lines.push(`**השאלה** — ${q.question}`, '', ...q.choices.map((choice, i) => `${i + 1}. ${choice}`),
        '', `**התשובה** — ${q.answerPosition}. ${q.choices[q.answerPosition - 1]}`,
        '', `**רמז לפי בקשה** — ${q.hint}`, '', `**ההסבר אחרי המענה** — ${q.explanation}`, '');
    }
  }
  return lines.join('\n');
}

try {
  const { values } = parseArgs({ options: {
    area: { type: 'string' }, station: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  }});
  if (values.help) {
    console.log(usage);
  } else {
    const report = await inventory(values);
    console.log(values.json ? JSON.stringify(report, null, 2) : markdown(report));
  }
} catch (error) {
  console.error(error.message, '\n' + usage);
  process.exitCode = 1;
}

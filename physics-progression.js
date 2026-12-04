// A seal is earned in a specific instrument after two distinct independent predictions.
export const physicsLevels = [
  { title: 'ניסוי ראשון', seals: 0, ids: ['inertia', 'lever-balance', 'wave-rope', 'thermal-particles', 'electric-loop'] },
  { title: 'לומדות למדוד', seals: 1, ids: ['free-fall', 'spring-scale', 'sound-medium', 'melting', 'mirror-ray'] },
  { title: 'משוות כמויות', seals: 3, ids: ['force-mass', 'gear-train', 'echo-ranging', 'mixing-cups', 'liquid-pressure'] },
  { title: 'עוקבות אחר שינוי', seals: 6, ids: ['ramp-energy', 'friction-brake', 'buoyancy', 'compass-current', 'refraction-tank'] },
  { title: 'מחברות מערכות', seals: 10, ids: ['pendulum-clock', 'pulley-lift', 'converging-lens', 'parallel-branches', 'gas-piston'] },
  { title: 'מפענחות תופעות', seals: 15, ids: ['collision', 'photons', 'charge-forces', 'tuning-beats', 'capacitor-charge'] },
];
const stations = new Map(physicsLevels.flatMap((level, index) => level.ids.map(id => [id, { ...level, number: index + 1 }])));
export const physicsLevelFor = id => stations.get(id);
export const sealGoal = count => count === 1 ? 'חותם אחד' : count + ' חותמים';

function hasSavedWork(record) {
  return !!record && !!(record.mastered || record.guidedDone || record.needsCoach || record.run || record.lesson ||
    record.free || record.reference || record.attempts > 0 || record.discoveries > 0 ||
    record.clean?.length || record.history?.length);
}

export function physicsAccess(records = {}) {
  const seals = [...stations.keys()].filter(id => records[id]?.mastered === true).length;
  const available = id => {
    const level = stations.get(id);
    return !!level && (seals >= level.seals || hasSavedWork(records[id]));
  };
  const next = physicsLevels.find(level => level.seals > seals);
  const current = physicsLevels.findLast(level => level.seals <= seals);
  return { seals, available, next, current };
}

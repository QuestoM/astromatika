// SI throughout, except where the control label explicitly uses a convenient laboratory unit.
const ramp = (time, duration) => Math.min(1, Math.max(0, time / duration));
const radians = (degrees) => (degrees * Math.PI) / 180;
export const benchModels = {
  'spring-scale'({ force, stiffness }, t) {
    const applied = force * ramp(t, 2);
    return { extension: (100 * applied) / stiffness, applied };
  },
  'gear-train'({ teeth, rpm }, t) {
    const output = (rpm * 20) / teeth;
    return {
      output,
      inputAngle: (t * rpm * Math.PI) / 30,
      outputAngle: (-t * output * Math.PI) / 30,
    };
  },
  'friction-brake'({ speed, friction }, t) {
    const drag = friction * 9.81,
      stopTime = speed / drag,
      elapsed = Math.min(t, stopTime);
    return {
      distance: speed * elapsed - 0.5 * drag * elapsed ** 2,
      speed: Math.max(0, speed - drag * t),
      stopTime,
    };
  },
  'pendulum-clock'({ length, gravity }, t) {
    const period = 2 * Math.PI * Math.sqrt(length / gravity);
    return { period, angle: radians(9) * Math.cos((2 * Math.PI * t) / period) };
  },
  'pulley-lift'({ strands, weight }, t) {
    const height = ramp(t, 4);
    return { pull: weight / strands, rope: height * strands, height };
  },
  'echo-ranging'({ distance, sound }, t) {
    const delay = (2 * distance) / sound,
      elapsed = Math.min(delay, t / 4);
    return {
      delay,
      elapsed,
      x: distance - Math.abs(distance - sound * elapsed),
      returned: t / 4 >= delay,
    };
  },
  'refraction-tank'({ angle, index }) {
    const incident = radians(angle),
      refracted = Math.asin(Math.sin(incident) / index);
    return { incident, refracted, degrees: (refracted * 180) / Math.PI };
  },
  'converging-lens'({ object, focal }) {
    const image = (focal * object) / (object - focal);
    return { image, enlargement: image / object };
  },
  'tuning-beats'({ difference, amplitude }, t) {
    const envelope = (time) =>
      Math.sqrt(
        Math.max(0, 1 + amplitude ** 2 + 2 * amplitude * Math.cos(2 * Math.PI * difference * time)),
      );
    return { rate: difference, envelope, now: envelope(t), minimum: 1 - amplitude };
  },
  'mixing-cups'({ hot, cold }, t) {
    const poured = ramp(t, 3);
    return {
      temperature: (hot * 80 + cold * 20) / (hot + cold),
      hotLeft: hot * (1 - poured),
      coldLeft: cold * (1 - poured),
      mixed: (hot + cold) * poured,
    };
  },
  'gas-piston'({ volume, temp }, t) {
    const current = 2 + (volume - 2) * ramp(t, 3);
    // The wall moves at a constant rate for three seconds. Accumulate the
    // distance in chamber-heights: a warmer particle travels faster, while
    // a smaller space shortens each trip at the same temperature.
    const moving = Math.min(3, t);
    const travelWhileMoving = volume === 2 ? moving : 6 * Math.log(current / 2) / (volume - 2);
    const verticalClock = travelWhileMoving + Math.max(0, t - 3) * 2 / volume;
    return { pressure: 100 * (temp / 300) * (2 / current), current, verticalClock };
  },
  'parallel-branches'({ resistor, voltage }) {
    const upper = voltage / resistor,
      lower = voltage / 6;
    return { upper, lower, total: upper + lower };
  },
  'capacitor-charge'({ resistance, capacitance }, t) {
    const tau = resistance * capacitance;
    return { tau, voltage: 6 * (1 - Math.exp(-t / tau)) };
  },
};

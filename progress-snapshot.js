// Progress contains plain JSON. Map ordering can change in storage or account
// reconciliation; arrays such as a learner's observation history are ordered.
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
export const progressObject = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
export const progressKeys = (...values) =>
  [...new Set(values.flatMap(value => Object.keys(progressObject(value))))].filter(key => !forbidden.has(key)).sort();

export function copyProgress(value) {
  if (Array.isArray(value)) return value.map(copyProgress);
  if (value && typeof value === 'object') {
    return Object.fromEntries(progressKeys(value)
      .filter(key => value[key] !== undefined)
      .map(key => [key, copyProgress(value[key])]));
  }
  return value;
}

export const progressSignature = value => JSON.stringify(copyProgress(value)) ?? '';

// The visual puzzle itself stays on the device. Each independent proof is
// just a seed and a SHA-256 digest of the prompt and illustration.
const challenge = /^(fold|tower|turn|cogs|nets|mosaic|safe|cargo|orbit|rails)\/([1-9]|1[0-2])$/;
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);

function validSlot(slot) {
  if (!object(slot) || Object.keys(slot).length !== 5 ||
      !Number.isSafeInteger(slot.at) || slot.at < 1 ||
      !Number.isInteger(slot.seed) || slot.seed < 0 || slot.seed > 0xffffffff ||
      typeof slot.assisted !== 'boolean' || typeof slot.solved !== 'boolean' ||
      !Array.isArray(slot.proofs) || slot.proofs.length > 2) return false;
  if (slot.seed === 0 && (slot.solved || slot.assisted)) return false;
  if (slot.seed === 1 && !slot.assisted) return false;
  return slot.proofs.every((proof,i) => {
    if (!Array.isArray(proof) || proof.length !== 2) return false;
    const [seed, hash] = proof;
    if (!Number.isInteger(seed) || seed < 2 || seed > slot.seed ||
        typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) return false;
    if (seed === slot.seed && (!slot.solved || slot.assisted)) return false;
    return !i || (seed > slot.proofs[i-1][0] && hash !== slot.proofs[i-1][1]);
  });
}

export function validMindDocument(value) {
  return object(value) && (Object.keys(value).length === 0 ||
    (Object.keys(value).length === 1 && object(value.slots) &&
      Object.entries(value.slots).every(([id,slot]) => challenge.test(id) && validSlot(slot))));
}

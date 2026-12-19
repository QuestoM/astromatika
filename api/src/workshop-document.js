// Only a bounded list of stall indexes or rover commands crosses the wire.
// Each stage holds the two distinct independent wins at most.
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
function draftValid(game,stage,draft) {
  if (!Array.isArray(draft) || draft.length > (game === 'rover' ? (stage > 12 ? 9 : 7) : 10)) return false;
  return draft.every((n,i) => Number.isInteger(n) && (i === 0 && game === 'rover'
    ? n >= 1 && n <= 3  // repeat count
    : n >= 0 && n <= (stage > 12 ? (game === 'market' ? 3 : 5) : 2)));
}
function slotValid(game,stage,slot) {
  if (!record(slot) || Object.keys(slot).length !== 6 || !draftValid(game,stage,slot.draft) ||
      !Number.isSafeInteger(slot.at) || slot.at < 1 ||
      !Number.isInteger(slot.seed) || slot.seed < 1 || slot.seed > 0xffffffff ||
      typeof slot.solved !== 'boolean' || typeof slot.assisted !== 'boolean' ||
      (slot.seed === 1 && !slot.assisted) || !Array.isArray(slot.proofs) || slot.proofs.length > 2) return false;
  return slot.proofs.every((pair,i) => {
    if (!Array.isArray(pair) || pair.length !== 2) return false;
    const [seed,variant] = pair;
    if (!Number.isInteger(seed) || seed < 2 || seed > slot.seed ||
        !Number.isSafeInteger(variant) || variant < 0 ||
        (seed === slot.seed && (!slot.solved || slot.assisted))) return false;
    return !i || (seed > slot.proofs[0][0] && variant !== slot.proofs[0][1]);
  });
}

export function validWorkshopDocument(game,value) {
  return !Object.keys(value).length || (record(value.slots) &&
    Object.entries(value.slots).every(([n,slot]) => /^(?:[1-9]|1[0-9]|2[0-4])$/.test(n) && slotValid(game,Number(n),slot)));
}

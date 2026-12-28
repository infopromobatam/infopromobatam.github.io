// Which stage this page is. Stage one lives in the engine files; the others are data and story in their own module.
const q = new URLSearchParams(location.search);
export const STAGE = [2, 3, 4, 5].includes(+q.get('stage')) ? +q.get('stage') : 1;
const at0 = q.get('at'), atN = Number(at0);
// A checkpoint index that is not a whole number on this stage's list starts the stage from the beginning.
export const AT = at0 === null || !Number.isInteger(atN) || atN < 0 || atN >= [4, 4, 4, 4, 14][STAGE - 1] ? null : atN;
export const L = STAGE > 1 ? (await import(`./stage${STAGE}.js`)).default : null;
export const BOOK = [
  ['Silent Entry', ['Start in the forest', 'With the access card', 'Raptor loose, escape the annex', 'Maintenance door']],
  ['Dead Air', ['Pump yard', 'With the fuse', 'Power restored', 'Office open']],
  ['Black Current', ['Office floor', 'With authorization', 'Server hacked, doors open', 'Stairwell open']],
  ['Cold Storage', ['Basement', 'With the drive', 'Inside the drain', 'Flood gate open']],
  ['Last Signal', ['Out of the drain, the raptor behind', 'Held by a guard', 'Free, light the flare', 'Flare burning', 'Helicopter down', 'With the boat key', 'With the fuel', 'Boat fuelled', 'The raptor is dead', 'Boat lowered', 'Aboard, start the engine', 'Engine running', 'The channel', 'The flood gate']]];

// Which stage this page is. Every stage is data and story in its own module; the engine files are the same for all three.
const q = new URLSearchParams(location.search), COUNT = [4, 4, 5];
export const STAGE = [1, 2, 3].includes(+q.get('stage')) ? +q.get('stage') : 1;
const at0 = q.get('at'), atN = Number(at0);
// A checkpoint index that is not a whole number on this stage's list starts the stage from the beginning.
export const AT = at0 === null || !Number.isInteger(atN) || atN < 0 || atN >= COUNT[STAGE - 1] ? null : atN;
export const L = (await import(`./stage${STAGE}.js`)).default;
export const BOOK = [
  ['Low Tide', ['The sandbar', 'With the tide key', 'Sluice open', 'The causeway']],
  ['Cold Chain', ['The dock', 'With the shift key', 'Belt running', 'Freezer shut']],
  ['The Light', ['The hill', 'Inside the hatchery', 'Ledger copied', 'The horn is dead', 'The jetty']]];

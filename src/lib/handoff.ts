import type { InterestId } from '../data/interests';

/** Tiny in-memory hand-off so a click on the home page can pre-select an item on another page. */
export const handoff: { interest: InterestId | null } = { interest: null };

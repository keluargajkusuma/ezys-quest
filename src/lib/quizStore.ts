import { storage } from './storage';
import { parseRun, type SavedRun } from './quizRun';
import { seasonKey } from './season';

/** One unfinished run per quiz: `param` is the route, a topic or quest:<Subject>. */
const key = (childId: string, param: string) => `ezysquest:run:${childId}${seasonKey()}:${param}`;

export const loadRun = (childId: string, param: string, week: string | null = null, stage: number | null = null): SavedRun | null =>
  parseRun(storage.getItem(key(childId, param)), week, stage);

export const saveRun = (childId: string, param: string, run: SavedRun) => storage.setItem(key(childId, param), JSON.stringify(run));

export const clearRun = (childId: string, param: string) => storage.removeItem(key(childId, param));

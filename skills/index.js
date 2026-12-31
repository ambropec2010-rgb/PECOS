// Sistema a plugin delle skill: punto di ingresso unico per server.js.
export { SKILLS, CATEGORIES, byId } from './catalog.js';
export { select, promptFor, MAX } from './router.js';
export { list, summary, statusOf, isEnabled, setEnabled, setFavorite, _reset } from './registry.js';
export { runSkill as run } from './runner.js';
export { logAction, readLog, readLog as log } from './log.js';

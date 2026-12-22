// Every story at once, for the recording scripts and the tests. A page in the
// browser opens one story at a time through dialogue-stories.js.
import { labels, library } from './dialogue-catalog.js';
import { openStory } from './dialogue-stories.js';
export * from './dialogue-stories.js';
export { image, labels } from './dialogue-catalog.js';
export { covers, invitations } from './dialogue-shelf.js';

await Promise.all(library.flatMap(({id}) => Object.keys(labels).map(lang => openStory(lang,id))));

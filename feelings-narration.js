import { feelingCases } from './feelings-cases.js';
import { spokenChoices } from './spoken-choices.js';

export const feelingsGroups = {
  all: 'כל הסיפורים', class: 'בכיתה', friends: 'בין חברות', home: 'בבית', street: 'בשכונה', safety: 'גבולות ועזרה',
};

export const feelings = ['עלבון', 'חשש', 'כעס', 'סקרנות', 'הקלה', 'רגשות מעורבים'];
export const observationPrompt = 'איזה משפט מתאר משהו שאפשר היה לראות או לשמוע?';
export const interpretationPrompt = 'נסי עדשה אחת. איזו מחשבה יכולה לעבור לדמות בראש?';
export const emotionPrompt = 'עם המחשבה הזאת, מה הדמות עשויה להרגיש?';

export function observations(story) {
  const plain = { text: story.observation, observed: true };
  const inferred = { text: story.assumption, observed: false };
  const n = feelingCases.indexOf(story);
  return n % 2 ? [inferred, plain] : [plain, inferred];
}

const guide = (id, text) => ({ id: 'feelings-' + id, character: 'luma', text });
export const feelingsGuideLines = [
  guide('intro', 'מחליפות עדשה עם לומה. ניכנס לסיפור דמיוני וננסה את אפרת. אירוע, פירוש, רגש ותגובה. אפשר לדלג על כל סיפור.'),
  guide('observe-again', 'האם ראינו את זה בסיפור, או שזאת מחשבה על מה שקרה? אפשר לקרוא שוב את הרגע בסיפור.'),
  guide('emotion', spokenChoices(feelings, emotionPrompt + ' כמה רגשות יכולים להתאים. מה נראה לך?')),
  ...feelingCases.flatMap(story => [
    guide('case-' + story.id, story.title + '. ' + story.scene),
    guide('observe-' + story.id, spokenChoices(observations(story).map(o => o.text), observationPrompt)),
    guide('lens-' + story.id, spokenChoices(story.lenses, interpretationPrompt)),
    guide('respond-' + story.id, spokenChoices(story.responses.map(r => r.line), 'איזו תגובה תרצי לנסות בסיפור?')),
    ...story.responses.map((r, i) => guide(reflectionCue(story.id, i), r.effect)),
  ]),
];

// Keep the original recording id for the first ending; each take follows
// only the scene that is currently on screen.
export function reflectionCue(storyId, index) {
  return 'reflect-' + storyId + (index === 1 ? '-b' : '');
}

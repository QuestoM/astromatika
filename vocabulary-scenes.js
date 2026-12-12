// Foils are matched to each scene: plausible words in English, but only one
// fits what the characters have seen or done. The first word is the headword.
export const wordScenes = Object.fromEntries([
  ['hello', 'It is our first meeting. I smile and say hello.', 'זאת הפגישה הראשונה שלנו. אני מחייכת ואומרת שלום.', 'goodbye', 'sorry', 'thanks'],
  ['goodbye', 'My friend boards the last bus home. I wave goodbye.', 'חברתי עולה על האוטובוס האחרון הביתה. אני מנופפת לה לשלום.', 'hello', 'please', 'yes'],
  ['please', 'The note says, “May I use your ruler, please?”', 'בפתק כתוב: ״אפשר להשתמש בסרגל שלך, בבקשה?״', 'sorry', 'yesterday', 'outside'],
  ['thanks', 'The pilot finds my lost ticket. I smile and say thanks.', 'הטייסת מוצאת את הכרטיס שאבד לי. אני מחייכת ואומרת תודה.', 'sorry', 'no', 'stop'],
  ['yes', '“Is this your bag?” It has my name on it. “Yes, it is mine!”', '״זה התיק שלך?״ השם שלי כתוב עליו. ״כן, הוא שלי!״', 'no', 'please', 'never'],
  ['no', '“Are all three seats taken?” Only two people are sitting there. “No, one is free.”', '״כל שלושת המושבים תפוסים?״ רק שני אנשים יושבים שם. ״לא, אחד פנוי.״', 'yes', 'always', 'hello'],
  ['sorry', 'I bump into someone and spill her water. “I am sorry! Can I help?”', 'אני נתקלת במישהי והמים שלה נשפכים. ״אני מצטערת! אפשר לעזור?״', 'ready', 'late', 'hungry'],
  ['again', 'The song is over. Everyone calls for the same song again.', 'השיר נגמר. כולם מבקשים לשמוע שוב את אותו שיר.', 'away', 'outside', 'never'],
  ['bridge', 'There is no boat. A bridge takes us over the river on foot.', 'אין סירה. גשר מאפשר לנו לעבור ברגל מעל הנהר.', 'station', 'tower', 'tunnel'],
  ['ticket', 'At the cinema door I show my ticket. It has my row and seat number.', 'בכניסה לקולנוע אני מציגה את הכרטיס שלי. רשומים עליו מספר השורה ומספר המושב.', 'screen', 'shelf', 'mirror'],
  ['shortcut', 'The long path takes ten minutes. We take a shortcut and arrive in three.', 'השביל הארוך לוקח עשר דקות. אנחנו הולכות בקיצור דרך ומגיעות תוך שלוש.', 'break', 'seat', 'picture'],
  ['queue', 'Three people are waiting for the bus. I join the end of the queue behind them.', 'שלושה אנשים מחכים לאוטובוס. אני מצטרפת אל סוף התור מאחוריהם.', 'road', 'bus', 'map'],
  ['borrow', 'My pencil broke. “May I borrow yours? I will give it back after class.”', 'העיפרון שלי נשבר. ״אפשר לשאול את שלך? אחזיר אותו אחרי השיעור.״', 'lend', 'keep', 'sell'],
  ['lend', 'You left your ruler at home. I can lend you mine until the bell rings.', 'שכחת את הסרגל בבית. אני יכולה להשאיל לך את שלי עד הצלצול.', 'borrow', 'bring back', 'receive'],
  ['missing', 'The box held ten pieces. Now there are nine. One piece is missing.', 'בקופסה היו עשרה חלקים. עכשיו יש תשעה. חלק אחד חסר.', 'extra', 'ready', 'full'],
  ['instead', 'The library is closed, so we go to the park instead.', 'הספרייה סגורה, אז אנחנו הולכות לפארק במקומה.', 'inside', 'below', 'apart'],
  ['compare', 'I put both photos side by side to compare the two shadows. Which one is longer?', 'אני מניחה את שתי התמונות זו לצד זו כדי להשוות בין הצללים. איזה מהם ארוך יותר?', 'hide', 'draw', 'erase'],
  ['estimate', 'We have no ruler yet. First we estimate the length and write “about 20 cm.”', 'עדיין אין לנו סרגל. תחילה אנחנו אומדות את האורך וכותבות ״בערך 20 ס״מ״.', 'double', 'copy', 'reduce'],
  ['predict', 'The ball is still at the top. Before I let go, I predict where it will land.', 'הכדור עדיין למעלה. לפני שאני משחררת אותו, אני חוזה היכן ינחת.', 'forget', 'measure', 'remember'],
  ['evidence', 'Someone says the class plant grew. Two dated photos beside a ruler give us evidence.', 'מישהו אומר שהצמח בכיתה גדל. שתי תמונות מתוארכות ליד סרגל נותנות לנו ראיה לכך.', 'permission', 'shade', 'ink'],
].map(([word, sentence, translation, ...foils]) => [word, { sentence, translation, foils }]));

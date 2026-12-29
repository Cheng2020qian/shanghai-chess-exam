export const HP_QUOTES = [
  { text: 'It is our choices that show what we truly are, far more than our abilities.', author: 'Albus Dumbledore', source: 'Harry Potter and the Chamber of Secrets' },
  { text: 'Happiness can be found, even in the darkest of times, if one only remembers to turn on the light.', author: 'Albus Dumbledore', source: 'Harry Potter and the Prisoner of Azkaban' },
  { text: 'It does not do to dwell on dreams and forget to live.', author: 'Albus Dumbledore', source: "Harry Potter and the Philosopher's Stone" },
  { text: 'It matters not what someone is born, but what they grow to be.', author: 'Albus Dumbledore', source: 'Harry Potter and the Goblet of Fire' },
  { text: 'We are only as strong as we are united, as weak as we are divided.', author: 'Albus Dumbledore', source: 'Harry Potter and the Goblet of Fire' },
  { text: 'Things we lose have a way of coming back to us in the end, if not always in the way we expect.', author: 'Luna Lovegood', source: 'Harry Potter and the Order of the Phoenix' },
  { text: 'The ones that love us never really leave us. And you can always find them in here.', author: 'Sirius Black', source: 'Harry Potter and the Prisoner of Azkaban' },
  { text: 'After all this time? Always.', author: 'Severus Snape', source: 'Harry Potter and the Deathly Hallows' },
  { text: 'Mischief managed.', author: 'Fred & George Weasley', source: 'Harry Potter and the Prisoner of Azkaban' },
  { text: 'To the well-organized mind, death is but the next great adventure.', author: 'Albus Dumbledore', source: "Harry Potter and the Philosopher's Stone" },
  { text: 'There is no good and evil, there is only power and those too weak to seek it.', author: 'Lord Voldemort', source: "Harry Potter and the Philosopher's Stone" },
  { text: 'Fear of a name increases fear of the thing itself.', author: 'Albus Dumbledore', source: "Harry Potter and the Philosopher's Stone" },
  { text: 'The truth. It is a beautiful and terrible thing, and should therefore be treated with great caution.', author: 'Albus Dumbledore', source: "Harry Potter and the Philosopher's Stone" },
  { text: 'I solemnly swear that I am up to no good.', author: 'Marauders Map', source: 'Harry Potter and the Prisoner of Azkaban' },
];

export const MAGIC_BACKGROUNDS = [
  'images/house-gryffindor.svg',
  'images/house-slytherin.svg',
  'images/house-ravenclaw.svg',
  'images/house-hufflepuff.svg',
  'images/magic-library.svg',
  'images/magic-stars.svg',
];

export function randomHeroPair(previousIndex = -1) {
  let idx = Math.floor(Math.random() * HP_QUOTES.length);
  if (idx === previousIndex && HP_QUOTES.length > 1) idx = (idx + 1) % HP_QUOTES.length;
  const bg = MAGIC_BACKGROUNDS[Math.floor(Math.random() * MAGIC_BACKGROUNDS.length)];
  return { index: idx, quote: HP_QUOTES[idx], bg };
}

// Timeline (single source of truth). 96 bpm: beat 0.625 s, bar 2.5 s
export const BEAT = .625, BAR = 2.5;
export const DUR = 56.25;

// Narration: [id, start, text as shown]; durations in voices/dur.json
export const VO = [
  ['n1', 5.0, "Every book is a door, if you're curious enough."],
  ['n2', 12.9, "Today's question: why is the sky blue?"],
  ['n3', 15.625, 'Sunlight looks white…'],
  ['n4', 17.4, "…but it's every colour, mixed together."],
  ['n5', 24.0, 'The air is full of tiny bits, too small to see.'],
  ['n6', 27.5, 'Blue and violet light are short, wiggly waves.', 2.55, 'They bounce around the most.'],
  ['n7', 33.3, 'Our eyes catch the blue best, so the whole sky glows blue.'],
  ['n8', 40.0, 'At sunset, light travels a long way through the air.'],
  ['n9', 43.125, 'The blue bounces away, and orange and red reach us.'],
  ['n10', 50.3, 'Close the book… but keep wondering.'],
];

// Kids' speech bubbles: [who, start, end, text]
export const BUB = [
  ['girl', 8.1, 10.9, 'Why is the sky blue?'],
  ['boy', 21.0, 22.5, 'Whoa!'],
  ['girl', 36.75, 38.7, "It's raining blue!"],
  ['boy', 46.25, 48.7, "So that's why sunsets are orange!"],
];

// Book mechanisms
export const TURNS = [[11.55, 12.75], [22.5, 23.75], [38.75, 40.0], [48.75, 50.0]];   // page turns (leaf flight)
export const SPREADS = 5;            // bedroom, sunlight, air, sunset, bedroom again
export const CLOSE = [52.5, 53.75];  // the big book closes (thump on the second number)
export const TITLE = [12.75, 15.6];  // title sign on strings
export const HIT = {
  sunTab: 15.625, beam: 16.25, strips: 18.75, air: 23.75, straight: 27.5, bounce: 28.75,
  hush: 32.1, fill: 33.125, rain: 33.2, sunset: 40.0, peel: 43.125, orange: 45.0, card: 54.375,
};

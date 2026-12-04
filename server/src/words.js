// Name filter for daily board names (copied from ArithmaFish's server/src/words.js; keep the two lists in step). Players type what they like (3-16 letters, numbers, spaces); names are checked
// after normalising tricks (0->o, 1->i, 3->e, 4->a, 5->s, 7->t, @->a, $->s, extra spaces, repeated letters).
// BLOCK_ANY: blocked anywhere inside a name. BLOCK_WORD: blocked as a whole word only (they appear inside harmless
// words otherwise). Add to these lists as reports come in.
export const BLOCK_ANY = [
  'fuck', 'fuk', 'fck', 'shit', 'bitch', 'btch', 'cunt', 'dick', 'cock', 'pussy', 'penis', 'vagina', 'boob', 'tits',
  'porn', 'sex', 'nude', 'naked', 'horny', 'whore', 'slut', 'bastard', 'asshole', 'arsehole', 'wank', 'jizz', 'cum',
  'nigg', 'nigga', 'faggot', 'fagot', 'retard', 'rape', 'rapist', 'nazi', 'hitler', 'kkk', 'kys', 'killyourself',
  'pedo', 'pedophile', 'molest', 'chink', 'spic', 'kike', 'tranny', 'dildo', 'anal', 'anus', 'orgasm', 'milf', 'fag'
];
export const BLOCK_WORD = ['ass', 'damn', 'hell', 'crap', 'piss', 'butt', 'poop', 'hoe', 'ho', 'gay', 'die', 'kill', 'hate'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'l' };
const squash = s => s.replace(/(.)\1+/g, '$1');   // "shiiiit" -> "shit"
export function nameProblem(raw) {
  const name = String(raw || '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 16) return 'Use 3 to 16 characters.';
  if (!/^[A-Za-z0-9 ]+$/.test(name)) return 'Use letters, numbers and spaces only.';
  if (/\d{5,}/.test(name.replace(/ /g, ''))) return 'Please pick a different name.';   // looks like a phone number
  const lower = name.toLowerCase(), leet = [...lower].map(c => LEET[c] ?? c).join('');
  const joined = leet.replace(/[^a-z]/g, ''), words = leet.split(/[^a-z]+/).filter(Boolean);
  for (const w of BLOCK_ANY) if (joined.includes(w) || squash(joined).includes(w)) return 'Please pick a different name.';
  for (const w of words) if (BLOCK_WORD.includes(w) || BLOCK_WORD.includes(squash(w))) return 'Please pick a different name.';
  if (/(insta|snap|tiktok|discord|youtube|twitter|http|www|com\b|gmail)/.test(joined)) return 'Please pick a different name.';   // no handles or links
  return null;
}
// Random names: for the "random name" button and anyone who hasn't picked one.
const ADJ = ['Brave', 'Sneaky', 'Jolly', 'Misty', 'Speedy', 'Lucky', 'Fuzzy', 'Sparkly', 'Tiny', 'Sleepy', 'Happy', 'Wobbly', 'Spooky', 'Mossy', 'Frosty', 'Glowy'];
const NOUN = ['Ghost', 'Wisp', 'Spirit', 'Sprout', 'Acorn', 'Lantern', 'Owl', 'Mushroom', 'Pinecone', 'Firefly', 'Fox', 'Moth', 'Toadstool', 'Puddle', 'Comet', 'Blobfish'];
export function randomName() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)], n = NOUN[Math.floor(Math.random() * NOUN.length)];
  return `${a} ${n}`.slice(0, 16);
}

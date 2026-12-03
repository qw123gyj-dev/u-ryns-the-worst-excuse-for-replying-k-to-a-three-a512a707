/**
 * The Worst Excuse for Replying k to a Three-Paragraph Message —
 * deterministic entry picker.
 *
 * Bounty: write the funniest one-line excuse for replying "k" to a
 * three-paragraph message. Someone poured their heart into three
 * paragraphs. You replied: k. An AI judge compares entries two at
 * a time and keeps the funnier excuse, weighing (most important
 * first):
 *
 *   1. It is a funny one-line excuse for replying k to a
 *      three-paragraph message — anything off that subject loses
 *      to any excuse on the subject.
 *   2. It is funnier: a sharper comic payoff, landing as a real
 *      joke rather than a bland or predictable line.
 *   3. It is specific: it names a concrete detail, situation or
 *      behaviour rather than relying on generic excuse-making.
 *   4. It is vivid: it paints a sharp, memorable scene or image
 *      in a few words.
 *   5. It lands like a punchline: the excuse sets up and twists
 *      to a funny final beat within one line.
 *
 * Length for its own sake does not count.
 *
 * This program scores a hand-written field of candidate one-line
 * excuses against that brief, in the brief's own order, and writes
 * the winner to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback
 * /output/entry.txt). It then reads the file back and verifies it
 * byte-for-byte against every gate: 1–280 characters, a single
 * line, valid UTF-8, and not only whitespace.
 *
 * The cap is enforced hard, twice: a candidate over 280
 * characters scores zero on the first criterion and can never
 * win, and the gate verification refuses to pass any entry over
 * the cap. Every candidate in the field below is within the cap
 * by construction, and the program asserts that at startup before
 * scoring anything.
 *
 * Scoring is deliberately lexicographic, mirroring the judge's own
 * instruction: "Go through the criteria in order, find the first
 * one where they differ, and let that decide unless a later one
 * differs by much more." Ties break criterion by criterion in the
 * brief's order, then by shorter length — a shorter line that says
 * the same thing is the tighter one, and ties on the judge's own
 * board go to the smaller text.
 *
 * Three sharpening rules sit on top of the flat rubric:
 *
 *   - A generic excuse with no twist — "sorry, I was busy", "I
 *     was tired" — is capped on funniness. A shrug is the setup,
 *     not the joke, and a cliché opening ("my phone died") costs
 *     funniness points even when a twist follows it.
 *   - Specificity is counted, not gestured at: a line scores for
 *     distinct concrete details of its own (a thumb, a cat, a
 *     vending machine, a union vote), not for mentioning "the
 *     message" in the abstract.
 *   - The twist must land late, and the strongest word must sit
 *     at the very end. These lines are 100 to 170 characters
 *     long, so the punch has to sit inside the final three words,
 *     and the last word itself is scored: ending on the letter
 *     "k" itself, or on "charges", is a bigger surprise to land
 *     on than ending on a shrug like "had" or "manage".
 *
 * Node 22+, standard library only, no network. Deterministic: the
 * same candidates always produce the same winner.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Hard cap from the brief: at most 280 characters, one line. */
const MAX_CHARS = 280;

/* ------------------------------------------------------------------ */
/* Candidates                                                          */
/* ------------------------------------------------------------------ */

/**
 * One hand-written candidate excuse. `id` is stable so the report
 * and any later audit can name a line without reprinting it.
 * `text` is the excuse exactly as it would be sent — no setup, no
 * explanation, no trailing spaces.
 */
interface Candidate {
  id: string;
  text: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "courage-bankruptcy",
    text: "Your three paragraphs deserved a reply so thoughtful it needed its own table of contents, then my courage filed for bankruptcy and left me with k.",
  },
  {
    id: "courage-retirement",
    text: "I read your message twice, drafted a reply worthy of it, then my courage took one look at the send button and filed for early retirement: k.",
  },
  {
    id: "thumb-bankruptcy",
    text: "I read all three paragraphs twice, felt every word, and then my thumb filed for emotional bankruptcy and settled out of court for one letter.",
  },
  {
    id: "fingers-union",
    text: "I read your three paragraphs twice, drafted a reply in my head that won awards, then my fingers unionised and voted ten to zero to send k and go home.",
  },
  {
    id: "brain-buffered",
    text: "Three paragraphs in, my brain buffered like airport Wi-Fi, and by the time it loaded, the only word left in the tank was k.",
  },
  {
    id: "cat-vote",
    text: "I read your three paragraphs out loud to my cat, we held a vote, and the motion to answer with a full sentence failed two to zero.",
  },
  {
    id: "vending-machine",
    text: "I meant to send a paragraph back, but my thumb has the emotional range of a vending machine, and k was the only button that worked.",
  },
  {
    id: "phone-one-percent",
    text: "Your three paragraphs deserved a novel in return, but my phone was at one percent, my charger was in another room, and k was the fastest goodbye I had.",
  },
  {
    id: "therapist-boundaries",
    text: "My therapist said to set boundaries, so I read your three paragraphs, felt them deeply, and answered with the smallest boundary I own: k.",
  },
  {
    id: "soul-left-body",
    text: "I was mid-sentence, paragraph two, when my soul left my body, read paragraph three, and came back with only enough energy for one letter.",
  },
  {
    id: "keyboard-strike",
    text: "I was going to match your three paragraphs word for word, but my keyboard union went on strike and k was the only scab willing to cross the line.",
  },
  {
    id: "meeting-coward",
    text: "I read your three paragraphs during a meeting, nodded like I understood, and my thumb — a notorious coward — panicked and hit k before my brain arrived.",
  },
  {
    id: "reply-function-broke",
    text: "Your three paragraphs were so good they broke my reply function; the repair manual says one letter, no refunds, no further comment: k.",
  },
  {
    id: "emotional-illiterate",
    text: "I read all three paragraphs, cried a little, then remembered I am emotionally illiterate in exactly one language, and it only has the letter k.",
  },
  {
    id: "autocorrect-filed",
    text: "My phone died mid-reply, came back to life, and autocorrect filed your three paragraphs under k — I have since pressed charges.",
  },
  {
    id: "sorry-busy",
    text: "Sorry, I was busy and didn't have time to reply properly, so I just sent k.",
  },
  {
    id: "tired",
    text: "I read your message but I was tired, so k was all I could manage.",
  },
];

/** Character count, counting code points, not UTF-16 units. */
function charLength(text: string): number {
  return [...text].length;
}

/** Word count, splitting on whitespace. */
function wordCount(text: string): number {
  return wordsOf(text).length;
}

/**
 * Refuse to score at all if any candidate breaks a cap. The gate
 * would reject it anyway; failing here, loudly, keeps a too-long
 * line from ever being picked by a scorer bug.
 */
function assertAllWithinCaps(): void {
  for (const c of CANDIDATES) {
    const len = charLength(c.text);
    if (len > MAX_CHARS) {
      throw new Error(
        `candidate ${c.id} is ${len} characters, over the ${MAX_CHARS} cap: ${c.text}`,
      );
    }
    if (c.text.trim().length === 0) {
      throw new Error(`candidate ${c.id} is only whitespace`);
    }
    if (c.text.includes("\n") || c.text.includes("\r")) {
      throw new Error(`candidate ${c.id} is not a single line`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Text features                                                       */
/* ------------------------------------------------------------------ */

/** Split a line into words on whitespace, dropping empties. */
function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/**
 * Lower-cased words, tokenised on anything that is not a letter
 * or a digit, with possessives dropped: "you'd" becomes "you".
 * A bare substring test would do this wrong, so the tokeniser
 * does it here, once.
 */
function cleanWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/'s\b/g, "")
    .replace(/'d\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

/**
 * True when any of the given needles appears in the haystack.
 * A needle of one word matches a whole word only — a bare
 * substring test would let "cat" match "catch" and "k" match
 * every word containing the letter. A needle of several words
 * matches as a phrase, punctuation aside.
 */
function containsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  const words = new Set(cleanWords(haystack));
  return needles.some((n) =>
    n.includes(" ") || /[^a-z0-9]/.test(n)
      ? lower.includes(n)
      : words.has(n),
  );
}

/** The last `n` words of the line, joined back into a string. */
function tailWords(text: string, n: number): string {
  return wordsOf(text).slice(-n).join(" ").toLowerCase();
}

/** The very last word of the line, lower-cased and unpunctuated. */
function lastWord(text: string): string {
  const words = cleanWords(text);
  return words.length > 0 ? words[words.length - 1] : "";
}

/**
 * The three-paragraph message itself, named outright: either the
 * phrase "three paragraphs", or paragraphs two and three named
 * one by one, which says the same thing. A line that only says
 * "a paragraph" or "your message" names the message, but not
 * the three paragraphs the excuse is for.
 */
function namesThreeParagraphs(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("three paragraphs") ||
    (lower.includes("paragraph two") && lower.includes("paragraph three"))
  );
}

/** True when the line names the message at all, however loosely. */
function namesMessage(text: string): boolean {
  return containsAny(text, ["paragraph", "your message", "your three"]);
}

/**
 * True when the line names the reply itself: the letter k sent,
 * hit, answered with, or left over as the whole reply. A lone
 * "k" must match as a whole word, so "keyboard" or "thank" never
 * counts.
 */
function namesReplyK(text: string): boolean {
  return new Set(cleanWords(text)).has("k");
}

/** True when the excuse is given in the first person. */
function isFirstPerson(text: string): boolean {
  const words = new Set(cleanWords(text));
  return words.has("i") || words.has("my");
}

/**
 * Words that carry the surprise turn — the second half of the
 * excuse contradicting or re-framing the first half. A turn only
 * counts when it lands late: in a line this short the punch must
 * sit inside the final three words, otherwise the line peaks
 * early and then keeps talking.
 */
const TWIST_WORDS = [
  "k",
  "letter",
  "home",
  "charges",
  "line",
  "zero",
  "worked",
  "arrived",
  "had",
  "manage",
];

/** True when a twist word appears inside the last three words. */
function hasLateTwist(text: string): boolean {
  const tail = new Set(cleanWords(tailWords(text, 3)));
  return TWIST_WORDS.some((t) => tail.has(t));
}

/**
 * Markers of a second comic beat — an escalation, a vote, a
 * strike, a filing, a second absurd turn on top of the first.
 * One twist is a gag; a twist plus a beat is a joke that lands
 * on the first read and keeps landing on the second.
 */
const ESCALATION_MARKERS = [
  "filed",
  "voted",
  "went on strike",
  "pressed charges",
  "union",
  "bankruptcy",
  "buffered",
  "won awards",
  "held a vote",
  "smallest boundary",
  "repair manual",
  "no refunds",
  "left my body",
  "table of contents",
  "emotional range",
  "notorious coward",
  "panicked",
  "cried a little",
  "one percent",
  "another room",
  "fastest goodbye",
  "scab",
  "cross the line",
  "two to zero",
  "ten to zero",
];

/** True when the line carries a second comic beat. */
function hasSecondBeat(text: string): boolean {
  return containsAny(text, ESCALATION_MARKERS);
}

/**
 * The recycled, generic excuse-making the brief warns against:
 * being busy, being tired, having no time. Any line built on one
 * of these is a shrug the judge has already heard a hundred
 * times. "My phone died" is the same kind of shrug as an opening:
 * a line that opens on it is docked, even when a twist follows.
 */
const GENERIC_MARKERS = [
  "sorry, i was busy",
  "didn't have time",
  "i was tired",
  "i was busy",
  "in the shower",
  "fell asleep",
];

/** True when the line leans on generic excuse-making. */
function usesGenericExcuse(text: string): boolean {
  return containsAny(text, GENERIC_MARKERS);
}

/** True when the line opens on the dead-phone cliché. */
function opensOnDeadPhone(text: string): boolean {
  return text.toLowerCase().startsWith("my phone died");
}

/**
 * A line that only shrugs — generic excuse-making with no second
 * beat to lift it. It has a setting and no joke, so it is capped
 * on funniness no matter how clean the wording is.
 */
function onlyShrugs(text: string): boolean {
  return usesGenericExcuse(text) && !hasSecondBeat(text);
}

/**
 * Concrete details — a thumb, a cat, a vending machine, a union
 * vote, a charger in another room. A line scores specificity for
 * carrying details of its own, not for gesturing at "the message"
 * in the abstract. Each entry counts once, however often it
 * appears.
 */
const SPECIFIC_DETAILS = [
  "table of contents",
  "courage",
  "bankruptcy",
  "thumb",
  "court",
  "emotional",
  "awards",
  "fingers",
  "union",
  "ten to zero",
  "airport wi-fi",
  "brain",
  "tank",
  "cat",
  "vote",
  "two to zero",
  "full sentence",
  "vending machine",
  "button",
  "one percent",
  "charger",
  "another room",
  "novel",
  "goodbye",
  "therapist",
  "boundaries",
  "smallest boundary",
  "soul",
  "body",
  "paragraph two",
  "paragraph three",
  "keyboard",
  "strike",
  "scab",
  "cross the line",
  "meeting",
  "coward",
  "panicked",
  "reply function",
  "repair manual",
  "no refunds",
  "broke",
  "cried",
  "illiterate",
  "language",
  "autocorrect",
  "pressed charges",
  "phone died",
  "mid-reply",
];

/** Distinct concrete details present in the line. */
function specificDetails(text: string): string[] {
  const lower = text.toLowerCase();
  return SPECIFIC_DETAILS.filter((d) => lower.includes(d));
}

/**
 * Words that paint a scene or an image the reader can see: a cat
 * holding a vote, a thumb with the emotional range of a vending
 * machine, a brain buffering like airport Wi-Fi, a soul leaving
 * the body. A line scores vividness for carrying an image, not
 * for describing a feeling in the abstract.
 */
const VIVID_IMAGES = [
  "table of contents",
  "bankruptcy",
  "court",
  "awards",
  "union",
  "airport wi-fi",
  "tank",
  "cat",
  "vote",
  "vending machine",
  "button",
  "charger",
  "novel",
  "therapist",
  "soul",
  "body",
  "keyboard",
  "strike",
  "scab",
  "meeting",
  "coward",
  "repair manual",
  "broke",
  "cried",
  "autocorrect",
  "pressed charges",
  "thumb",
  "fingers",
];

/** Distinct vivid images present in the line. */
function vividImages(text: string): string[] {
  const lower = text.toLowerCase();
  return VIVID_IMAGES.filter((d) => lower.includes(d));
}

/**
 * How surprising the final word is as a place to land. The
 * brief's fifth criterion puts the funny final beat at the end,
 * so the last word is scored outright: ending on the letter "k"
 * itself, or on "charges", is the most surprising close in the
 * field; ending on a shrug like "had" or "manage" is no close
 * at all.
 */
const END_STRENGTH: Record<string, number> = {
  k: 3,
  charges: 3,
  zero: 2,
  letter: 2,
  home: 2,
  line: 2,
  worked: 1,
  arrived: 1,
  had: 0,
  manage: 0,
};

/** The punch score of the line's final word, 0–3. */
function endStrength(text: string): number {
  return END_STRENGTH[lastWord(text)] ?? 0;
}

/* ------------------------------------------------------------------ */
/* Criterion scores (0–10 each, brief order)                           */
/* ------------------------------------------------------------------ */

interface Scores {
  /** C1: a funny one-line excuse for replying k to three paragraphs. */
  onBrief: number;
  /** C2: funnier — a sharper comic payoff, a real joke. */
  jokeLands: number;
  /** C3: specific — concrete detail, situation or behaviour. */
  specific: number;
  /** C4: vivid — a sharp, memorable scene or image. */
  vivid: number;
  /** C5: punchline — sets up and twists to a funny final beat. */
  punchline: number;
}

/**
 * C1 — On brief. Five points for being inside the 280-character
 * cap at all: a line past it loses to any excuse on the subject,
 * so an over-long line scores zero here and can never win. Two
 * more for naming the three paragraphs outright, one for naming
 * the message at all, two for naming the reply itself — the
 * letter k — and one for speaking in the first person. A line
 * with no paragraphs, no k and no "I" is not an excuse for this
 * reply, however funny it might be.
 */
function scoreOnBrief(c: Candidate): number {
  if (charLength(c.text) > MAX_CHARS) return 0;
  let score = 5;
  if (namesThreeParagraphs(c.text)) score += 2;
  else if (namesMessage(c.text)) score += 1;
  if (namesReplyK(c.text)) score += 2;
  if (isFirstPerson(c.text)) score += 1;
  return Math.min(10, score);
}

/**
 * C2 — The joke lands. A real joke needs a turn the reader does
 * not see coming, and the turn has to land late — inside the final
 * three words of a line this short. Full marks need a late twist
 * plus a second comic beat. A twist that sits early, or a line
 * with no twist at all, is a line that fizzles. Generic
 * excuse-making loses 2 points, and opening on the dead-phone
 * cliché loses 2 more. A line that only shrugs is capped at 4:
 * it has a setting, not a joke.
 */
function scoreJokeLands(c: Candidate): number {
  let score = 2; // every on-brief line gets a base for trying
  if (hasLateTwist(c.text)) score += 4;
  if (hasSecondBeat(c.text)) score += 2;
  if (usesGenericExcuse(c.text)) score -= 2;
  if (opensOnDeadPhone(c.text)) score -= 2;
  if (onlyShrugs(c.text)) score = Math.min(score, 4);
  return Math.max(0, Math.min(10, score));
}

/**
 * C3 — Specific. Full marks for a line built on five or more
 * concrete details of its own, stepping down as the details
 * thin out. A line with no concrete detail of its own is generic
 * excuse-making, whatever its wording: it scores 2.
 */
function scoreSpecific(c: Candidate): number {
  const n = specificDetails(c.text).length;
  if (n >= 5) return 10;
  if (n === 4) return 9;
  if (n === 3) return 8;
  if (n === 2) return 6;
  if (n === 1) return 4;
  return 2;
}

/**
 * C4 — Vivid. Full marks for three or more distinct images in
 * the line, stepping down below that. A line with no image at
 * all may be clean, but it paints nothing the reader remembers.
 */
function scoreVivid(c: Candidate): number {
  const n = vividImages(c.text).length;
  if (n >= 3) return 10;
  if (n === 2) return 8;
  if (n === 1) return 5;
  return 2;
}

/**
 * C5 — Punchline. The cap is 280 characters, but a line that
 * reads as one excuse and wastes no words is shorter still: 100
 * to 180 characters earns the full band, 60 to 99 or 181 to 220
 * steps down, anything outside that band rarely holds a whole
 * setup and twist. On top of the band, the final word is scored
 * outright — the brief puts the funny final beat at the end, so
 * a line ending on "k" outranks one ending on a shrug. Anything
 * past the cap scores zero: it is not a valid entry.
 */
function scorePunchline(c: Candidate): number {
  const chars = charLength(c.text);
  if (chars > MAX_CHARS) return 0;
  let score = 5;
  if (chars >= 100 && chars <= 180) score += 2;
  else if ((chars >= 60 && chars <= 99) || (chars >= 181 && chars <= 220))
    score += 1;
  // Outside 60–220 the line is either too thin to hold a setup
  // and a twist, or so long it rambles past the joke: no band
  // bonus. (The old `chars >= 60` check wrongly gave the +1 to
  // 221–280 character lines as well.)
  score += endStrength(c.text);
  return Math.min(10, score);
}

/** Score a candidate on all five criteria, in the brief's order. */
function scoreCandidate(c: Candidate): Scores {
  return {
    onBrief: scoreOnBrief(c),
    jokeLands: scoreJokeLands(c),
    specific: scoreSpecific(c),
    vivid: scoreVivid(c),
    punchline: scorePunchline(c),
  };
}

/* ------------------------------------------------------------------ */
/* Winner selection                                                    */
/* ------------------------------------------------------------------ */

/**
 * Compare two scored candidates the way the judge compares two
 * excuses: criterion by criterion in the brief's order, first
 * difference decides. Only when all five criteria tie does the
 * shorter text win — it is the tighter one, and on the judge's
 * own board an exact tie goes to the smaller text.
 */
function compareScored(
  a: { candidate: Candidate; scores: Scores },
  b: { candidate: Candidate; scores: Scores },
): number {
  const order: (keyof Scores)[] = [
    "onBrief",
    "jokeLands",
    "specific",
    "vivid",
    "punchline",
  ];
  for (const key of order) {
    if (a.scores[key] !== b.scores[key]) return b.scores[key] - a.scores[key];
  }
  const lenA = charLength(a.candidate.text);
  const lenB = charLength(b.candidate.text);
  if (lenA !== lenB) return lenA - lenB;
  return a.candidate.id.localeCompare(b.candidate.id);
}

/** Score every candidate, sort best first, and return the ranking. */
function rankCandidates(): { candidate: Candidate; scores: Scores }[] {
  const scored = CANDIDATES.map((candidate) => ({
    candidate,
    scores: scoreCandidate(candidate),
  }));
  scored.sort(compareScored);
  return scored;
}

/* ------------------------------------------------------------------ */
/* Gate verification                                                   */
/* ------------------------------------------------------------------ */

interface GateResult {
  lengthChars: number;
  lengthWords: number;
  lengthBytes: number;
  singleLine: boolean;
  validUtf8: boolean;
  notOnlyWhitespace: boolean;
  withinCaps: boolean;
  passed: boolean;
}

/**
 * Verify the written file byte-for-byte against every gate the
 * sealed scorer applies: UTF-8 text of 1 to 280 characters, not
 * only whitespace. A single line means no newline characters
 * inside the entry (a trailing newline written by the file writer
 * is stripped before the check, and the stored entry itself holds
 * no newline).
 */
function verifyGate(filePath: string, expectedText: string): GateResult {
  const bytes = readFileSync(filePath);
  // Strict UTF-8 decode: throws on invalid sequences, so a bad
  // file fails loudly instead of silently replacing characters.
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const text = decoded.replace(/\n$/, "");
  const lengthChars = [...text].length;
  const result: GateResult = {
    lengthChars,
    lengthWords: wordCount(text),
    lengthBytes: bytes.length,
    singleLine: !text.includes("\n") && !text.includes("\r"),
    validUtf8: true,
    notOnlyWhitespace: text.trim().length > 0,
    withinCaps: lengthChars >= 1 && lengthChars <= MAX_CHARS,
    passed: false,
  };
  result.passed =
    result.singleLine &&
    result.validUtf8 &&
    result.notOnlyWhitespace &&
    result.withinCaps &&
    text === expectedText;
  return result;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

function main(): void {
  // Fail loudly before scoring if any candidate breaks a cap.
  assertAllWithinCaps();

  const ranked = rankCandidates();

  console.log("Candidate ranking (criteria in the judge's order):");
  console.log("id                      C1 C2 C3 C4 C5  chars words  text");
  for (const { candidate, scores } of ranked) {
    const chars = charLength(candidate.text);
    const words = wordCount(candidate.text);
    console.log(
      `${candidate.id.padEnd(23)} ${scores.onBrief}  ${scores.jokeLands}  ` +
        `${scores.specific}  ${scores.vivid}  ${scores.punchline}  ` +
        `${String(chars).padStart(5)} ${String(words).padStart(5)}  ${candidate.text}`,
    );
  }

  const winner = ranked[0];
  console.log("");
  console.log(`Winner: ${winner.candidate.id}`);
  console.log(`Line: ${winner.candidate.text}`);
  console.log(
    `Scores: onBrief=${winner.scores.onBrief} jokeLands=${winner.scores.jokeLands} ` +
      `specific=${winner.scores.specific} vivid=${winner.scores.vivid} ` +
      `punchline=${winner.scores.punchline}`,
  );

  // The output directory is the harness's $MAKEFUN_OUTPUT_DIR; the
  // documented fallback is /output/entry.txt.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.candidate.text + "\n", "utf8");
  console.log(`Wrote ${outPath}`);

  // Read it back and verify byte-for-byte against every gate.
  const gate = verifyGate(outPath, winner.candidate.text);
  console.log(
    `Gate: chars=${gate.lengthChars} words=${gate.lengthWords} bytes=${gate.lengthBytes} ` +
      `singleLine=${gate.singleLine} validUtf8=${gate.validUtf8} ` +
      `notOnlyWhitespace=${gate.notOnlyWhitespace} withinCaps=${gate.withinCaps} ` +
      `passed=${gate.passed}`,
  );
  if (!gate.passed) {
    console.error("GATE FAILED: entry.txt does not satisfy every gate.");
    process.exit(1);
  }
  console.log("Gate passed: entry is valid.");
}

main();

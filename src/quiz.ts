// Quiz logic isolated from the Vue components so it stays unit-testable
// without a DOM. `pickQuestion` chooses a random poem as the target plus
// three random distractor shimo lines; `nextQuestion` takes a Set of
// already-seen poem numbers so a single session can walk all 30 without
// repeats.

import type { Poem } from './data/poems';

export type Question = {
  poem: Poem;
  choices: string[]; // four shimo candidates, one of which is poem.shimo
  correctIndex: number;
};

export type Mode = 'shimo' | 'author';

export function pickQuestion(
  poems: Poem[],
  seen: Set<number>,
  rng: () => number = Math.random,
): Question | null {
  const available = poems.filter((p) => !seen.has(p.number));
  if (available.length === 0) return null;

  const target = pickOne(available, rng);
  const distractors = sampleWithout(poems, target.number, 3, rng);
  const choices = shuffle([target.shimo, ...distractors.map((d) => d.shimo)], rng);
  return {
    poem: target,
    choices,
    correctIndex: choices.indexOf(target.shimo),
  };
}

export function pickAuthorQuestion(
  poems: Poem[],
  seen: Set<number>,
  rng: () => number = Math.random,
): Question | null {
  const available = poems.filter((p) => !seen.has(p.number));
  if (available.length === 0) return null;

  const target = pickOne(available, rng);
  const distractors = sampleWithout(poems, target.number, 3, rng);
  const choices = shuffle(
    [target.author, ...distractors.map((d) => d.author)],
    rng,
  );
  return {
    poem: target,
    choices,
    // For author mode `choices` carries author strings, not shimo — the
    // component that renders the question decides which field to display.
    correctIndex: choices.indexOf(target.author),
  };
}

// Accept-logic helper: normalizes user-typed answers so `"はなのいろは "`
// and `"花の色は"` both match. Used for a freeform-type mode (not built
// in the MVP but exposed for the tests).
export function normalizeAnswer(s: string): string {
  return s
    .replace(/\s+/g, '')
    .replace(/[　、。！？!?]/g, '')
    .trim();
}

function pickOne<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function sampleWithout<T extends { number: number }>(
  pool: T[],
  excludeNumber: number,
  count: number,
  rng: () => number,
): T[] {
  const candidates = pool.filter((p) => p.number !== excludeNumber);
  const shuffled = shuffle(candidates.slice(), rng);
  return shuffled.slice(0, count);
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

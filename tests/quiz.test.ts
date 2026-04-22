import { describe, expect, it } from 'vitest';
import { POEMS, type Poem } from '../src/data/poems';
import { normalizeAnswer, pickAuthorQuestion, pickQuestion } from '../src/quiz';

// Seeded RNG so the "random" in the tests is deterministic.
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return ((s >>> 0) / 0x100000000);
  };
}

const samplePoems: Poem[] = POEMS.slice(0, 10);

describe('pickQuestion', () => {
  it('returns null when every poem is already seen', () => {
    const seen = new Set(samplePoems.map((p) => p.number));
    expect(pickQuestion(samplePoems, seen, seeded(1))).toBeNull();
  });

  it('never targets a poem already in seen', () => {
    const seen = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
    for (let i = 0; i < 20; i++) {
      const q = pickQuestion(samplePoems, seen, seeded(i * 7 + 1));
      expect(q).not.toBeNull();
      expect(seen.has(q!.poem.number)).toBe(false);
    }
  });

  it('emits four unique choices including the correct shimo', () => {
    const q = pickQuestion(samplePoems, new Set(), seeded(42))!;
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices).size).toBe(4);
    expect(q.choices).toContain(q.poem.shimo);
    expect(q.choices[q.correctIndex]).toBe(q.poem.shimo);
  });

  it('spreads the correct answer across every index over many runs', () => {
    const counts = [0, 0, 0, 0];
    for (let seed = 0; seed < 400; seed++) {
      const q = pickQuestion(samplePoems, new Set(), seeded(seed))!;
      counts[q.correctIndex]!++;
    }
    // Each bucket should be >50 in 400 trials (expected 100). If shuffle
    // were broken we'd see near-0 in at least one bucket.
    for (const c of counts) expect(c).toBeGreaterThan(50);
  });
});

describe('pickAuthorQuestion', () => {
  it('returns author strings in choices, not shimo', () => {
    const q = pickAuthorQuestion(samplePoems, new Set(), seeded(7))!;
    for (const c of q.choices) {
      expect(samplePoems.some((p) => p.author === c)).toBe(true);
    }
    expect(q.choices[q.correctIndex]).toBe(q.poem.author);
  });
});

describe('normalizeAnswer', () => {
  it('strips whitespace and punctuation', () => {
    expect(normalizeAnswer('はな の いろ は')).toBe('はなのいろは');
    expect(normalizeAnswer('はなのいろは、')).toBe('はなのいろは');
    expect(normalizeAnswer('　花　の　色　は　')).toBe('花の色は');
  });
});

describe('dataset', () => {
  it('has consistent Poem shape across every entry', () => {
    for (const p of POEMS) {
      expect(p.number).toBeGreaterThanOrEqual(1);
      expect(p.number).toBeLessThanOrEqual(100);
      expect(p.author.length).toBeGreaterThan(0);
      expect(p.kami.length).toBeGreaterThan(0);
      expect(p.shimo.length).toBeGreaterThan(0);
      expect(p.kamiYomi.length).toBeGreaterThan(0);
      expect(p.shimoYomi.length).toBeGreaterThan(0);
    }
  });

  it('has unique poem numbers', () => {
    const nums = POEMS.map((p) => p.number);
    expect(new Set(nums).size).toBe(nums.length);
  });

  it('has unique shimo lines (so pick-the-shimo mode has no ties)', () => {
    const shimos = POEMS.map((p) => p.shimo);
    expect(new Set(shimos).size).toBe(shimos.length);
  });
});

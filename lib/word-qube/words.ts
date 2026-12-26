import raw from "./data/words.json";
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, type CubeKind } from "./config";

// The dictionary is data, not code. Swap the JSON to change the vocabulary.
interface WordData {
  meta: { source: string; license: string };
  common: string[];
  accept: string[];
}

const data = raw as unknown as WordData;

const acceptSet = new Set<string>(data.accept);
const acceptByLength = new Map<number, string[]>();
for (let len = MIN_WORD_LENGTH; len <= MAX_WORD_LENGTH; len++) {
  acceptByLength.set(len, []);
}
for (const word of data.accept) {
  const bucket = acceptByLength.get(word.length);
  if (bucket) bucket.push(word);
}

const commonByRange = new Map<string, string[]>();

export const wordData = data;

export function isValidWord(word: string): boolean {
  return acceptSet.has(word.toLowerCase());
}

// Words the row generator may use for a level's letter range (cached).
export function commonWordsForRange(minLen: number, maxLen: number): string[] {
  const key = `${minLen}-${maxLen}`;
  const cached = commonByRange.get(key);
  if (cached) return cached;
  const list = data.common.filter((w) => w.length >= minLen && w.length <= maxLen);
  commonByRange.set(key, list);
  return list;
}

export interface RowWordHint {
  word: string;
  indices: number[];
}

function playableLetters(letters: string[], kinds?: CubeKind[]): string[] {
  if (!kinds) return letters;
  return letters.filter((_, i) => kinds[i] !== "keep");
}

// All accepted dictionary words that can be made from the letters in one row.
// Letters can be used in any order. Each cube can be used once per word.
export function findWordsInRow(
  letters: string[],
  exclude: string[] = [],
  kinds?: CubeKind[]
): RowWordHint[] {
  const source = kinds ? playableLetters(letters, kinds) : letters;
  const available = new Map<string, number>();
  for (const ch of source) {
    available.set(ch, (available.get(ch) ?? 0) + 1);
  }

  const skip = new Set(exclude);
  const found: RowWordHint[] = [];
  const maxLen = Math.min(MAX_WORD_LENGTH, source.length);

  for (let len = MIN_WORD_LENGTH; len <= maxLen; len++) {
    const bucket = acceptByLength.get(len) ?? [];
    for (const word of bucket) {
      if (skip.has(word)) continue;
      if (!fits(word, available)) continue;
      const indices = indicesForWord(word, letters, kinds);
      if (indices) found.push({ word, indices });
    }
  }
  return found;
}

export function bestHintForRow(
  letters: string[],
  exclude: string[] = [],
  kinds?: CubeKind[]
): RowWordHint | null {
  const all = findWordsInRow(letters, exclude, kinds);
  if (all.length === 0) return null;
  all.sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  return all[0];
}

export function hasKeepSafeWord(
  letters: string[],
  kinds: CubeKind[],
  exclude: string[] = []
): boolean {
  return findWordsInRow(letters, exclude, kinds).length > 0;
}

function fits(word: string, available: Map<string, number>): boolean {
  const need = new Map<string, number>();
  for (const ch of word) {
    const n = (need.get(ch) ?? 0) + 1;
    if (n > (available.get(ch) ?? 0)) return false;
    need.set(ch, n);
  }
  return true;
}

function indicesForWord(
  word: string,
  letters: string[],
  kinds?: CubeKind[]
): number[] | null {
  const used = new Set<number>();
  const indices: number[] = [];
  for (const ch of word) {
    const idx = letters.findIndex(
      (l, i) => l === ch && !used.has(i) && (!kinds || kinds[i] !== "keep")
    );
    if (idx < 0) return null;
    used.add(idx);
    indices.push(idx);
  }
  return indices;
}

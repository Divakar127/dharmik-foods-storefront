import type { FamilyVariety, ProductFamily } from "./families";

/** Lower-case, strip accents and punctuation (keeps Tamil and other scripts), collapse spaces. */
export function normalize(text: string) {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}
const squash = (text: string) => text.replace(/\s+/g, "");

/** True when two words are at most one edit apart (typo tolerance for words of 5+ letters). */
function nearly(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    // One swap of neighbouring letters ("quial" → "quail") counts as a single typo.
    const diff = [...a].map((char, index) => char !== b[index] ? index : -1).filter(index => index >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return true;
  }
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Does one query token appear in this text? Substring, space-insensitive, or a one-letter typo of a word. */
function tokenIn(token: string, text: string) {
  if (!text) return false;
  // Short words must start a word ("red" ≠ "sprouted"); longer ones may sit anywhere, spaces ignored ("horsegram").
  if (token.length < 4) return text.split(" ").some(word => word.startsWith(token));
  if (text.includes(token) || squash(text).includes(token)) return true;
  // Typo tolerance only for words of 5+ letters, so "rice" never matches "rich".
  if (token.length < 5) return false;
  return text.split(" ").some(word => word.length >= 5 && (nearly(token, word) || nearly(token, word.slice(0, token.length))));
}

export type FamilyMatch = { family: ProductFamily; score: number; varieties: FamilyVariety[] };

/**
 * Elastic family search: every query word must appear somewhere in the family — its name, local name,
 * introduction, category, types, or any variety name. Variety hits are returned so the card can show them.
 */
export function searchFamilies(families: ProductFamily[], query: string): FamilyMatch[] {
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (!tokens.length) return families.map(family => ({ family, score: 0, varieties: [] }));
  const results: FamilyMatch[] = [];
  for (const family of families) {
    const name = normalize(`${family.name} ${family.local_name || ""}`);
    const about = normalize(`${family.introduction} ${family.category} ${(family.groups || []).join(" ")}`);
    const varieties = (family.varieties || []).map(variety => ({ variety, text: normalize(`${variety.name} ${variety.group || ""}`) }));
    let score = 0, ok = true;
    for (const token of tokens) {
      const inName = tokenIn(token, name), inVariety = varieties.some(entry => tokenIn(token, entry.text)), inAbout = tokenIn(token, about);
      if (!inName && !inVariety && !inAbout) { ok = false; break; }
      score += inName ? 3 : inVariety ? 2 : 1;
    }
    if (!ok) continue;
    // Varieties matching every word win ("red kollu" → only the red ones); otherwise any word that hits a variety.
    const everyWord = varieties.filter(entry => tokens.every(token => tokenIn(token, entry.text)));
    // A query that names the family itself ("kollu", "honey") shows the family, not every variety as a "match".
    const namesFamily = tokens.every(token => tokenIn(token, name));
    const matched = namesFamily && !everyWord.some(entry => tokens.some(token => !tokenIn(token, name) || tokenIn(token, normalize(entry.variety.name)) && tokens.length > 1)) ? []
      : (everyWord.length ? everyWord : varieties.filter(entry => tokens.some(token => tokenIn(token, entry.text)))).map(entry => entry.variety);
    results.push({ family, score: score + (normalize(family.name).startsWith(tokens[0]) ? 2 : 0), varieties: matched });
  }
  return results.sort((a, b) => b.score - a.score || a.family.sort_order - b.family.sort_order);
}

/** Wrap the parts of `text` that match the query in <mark>, for highlighting. */
export function highlightParts(text: string, query: string): { text: string; hit: boolean }[] {
  const tokens = normalize(query).split(" ").filter(token => token.length > 1);
  if (!tokens.length) return [{ text, hit: false }];
  const pattern = new RegExp(`(${tokens.map(token => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "giu");
  return text.split(pattern).filter(Boolean).map(part => ({ text: part, hit: tokens.includes(part.toLocaleLowerCase()) }));
}

/** Ranges whose name or varieties match every word: strong enough to suggest the range itself. */
export function rangeMatches(families: ProductFamily[], query: string): FamilyMatch[] {
  const words = normalize(query).split(" ").filter(Boolean).length;
  return words ? searchFamilies(families, query).filter(match => match.score >= words * 2) : [];
}

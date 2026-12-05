/* Dictionary access: corpus lexicon first, CEDICT shards as a fallback. */

const DATA = "./data/";
const LEXICON_URL = `${DATA}lexicon.json`;
const HEADWORDS_URL = `${DATA}dict/headwords.json`;
const MAX_READINGS = 8;
const MAX_DEFS = 6;
const MAX_BREAKDOWN_DEFS = 3;

let lexiconPromise = null;
let headwordsPromise = null;
const entryCache = new Map();
const shardPromises = new Map();

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function loadHeadwords() {
  if (!headwordsPromise) {
    headwordsPromise = fetchJson(HEADWORDS_URL)
      .then((list) => new Set(list))
      .catch((error) => {
        headwordsPromise = null;
        throw error;
      });
  }
  return headwordsPromise;
}

export function loadLexicon() {
  if (!lexiconPromise) {
    lexiconPromise = fetchJson(LEXICON_URL).catch((error) => {
      lexiconPromise = null;
      throw error;
    });
  }
  return lexiconPromise;
}

function shardKey(word) {
  return word.codePointAt(0).toString(16);
}

function shardEntries(word) {
  const hex = shardKey(word);
  if (!shardPromises.has(hex)) {
    const pending = fetchJson(`${DATA}dict/shards/${hex}.json`)
      .then((data) => (Array.isArray(data.entries) ? data.entries : []))
      .catch((error) => {
        // A missing shard file means no headword starts with this character.
        if (error && error.status === 404) return [];
        shardPromises.delete(hex);
        throw error;
      });
    shardPromises.set(hex, pending);
  }
  return shardPromises.get(hex);
}

function readingRank(defs) {
  const first = defs.length ? String(defs[0] || "") : "";
  if (/^surname\b/i.test(first)) return 4;
  if (/^(old |ancient )?variant of\b/i.test(first)) return 3;
  if (/^(colloquial|literary|Taiwan|archaic) (reading|pronunciation)\b/i.test(first)) return 2;
  if (/^used in\b/i.test(first)) return 1;
  return 0;
}

function normalizeReadings(readings) {
  const candidates = [];
  const seen = new Set();

  for (const item of readings || []) {
    if (!Array.isArray(item)) continue;
    const pinyin = String(item[0] || "");
    if (!pinyin) continue;
    const defs = Array.isArray(item[1]) ? item[1].slice(0, MAX_DEFS) : [];
    const key = `${pinyin}|${defs.join("|")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ pinyin, defs, rank: readingRank(defs) });
  }

  // CEDICT ships surname and "variant of" stubs, sometimes with the same
  // pinyin as the real sense (夜, 春). Rank first, then keep one per pinyin.
  candidates.sort((left, right) => left.rank - right.rank);

  const result = [];
  const used = new Set();
  for (const candidate of candidates) {
    if (used.has(candidate.pinyin)) continue;
    used.add(candidate.pinyin);
    result.push({ pinyin: candidate.pinyin, defs: candidate.defs });
    if (result.length >= MAX_READINGS) break;
  }

  return result;
}

function fromShard(entries, word) {
  const result = [];
  for (const entry of entries) {
    if (!entry || entry.h !== word) continue;
    result.push([entry.p, entry.d]);
  }
  return result;
}

export async function lookup(word) {
  if (!word) return { headword: "", readings: [], missing: true };
  if (entryCache.has(word)) return entryCache.get(word);

  const lexicon = await loadLexicon();
  let readings = normalizeReadings(lexicon.words?.[word] || lexicon.chars?.[word]);

  if (!readings.length) {
    readings = normalizeReadings(fromShard(await shardEntries(word), word));
  }

  const entry = { headword: word, readings, missing: readings.length === 0 };
  entryCache.set(word, entry);
  return entry;
}

export async function traditional(word) {
  if (!word) return "";
  try {
    const entries = await shardEntries(word);
    const hit = entries.find((entry) => entry.h === word);
    if (!hit || !hit.t || hit.t === hit.h) return "";
    return hit.t;
  } catch {
    return "";
  }
}

export async function breakdown(word) {
  if (!word) return [];
  const lexicon = await loadLexicon();
  return Array.from(word).map((ch) => {
    const readings = lexicon.chars?.[ch] || lexicon.words?.[ch] || [];
    const first = Array.isArray(readings[0]) ? readings[0] : null;
    return {
      ch,
      pinyin: first ? String(first[0] || "") : "",
      defs: first && Array.isArray(first[1]) ? first[1].slice(0, MAX_BREAKDOWN_DEFS) : [],
      missing: !first,
    };
  });
}

export function prefetch() {
  loadHeadwords().catch(() => {});
  loadLexicon().catch(() => {});
}

export function __reset() {
  lexiconPromise = null;
  headwordsPromise = null;
  entryCache.clear();
  shardPromises.clear();
}

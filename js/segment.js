/* Segmentation: Intl.Segmenter with a greedy dictionary fallback. */

export const MAX_MERGE_CHARS = 6;
export const MAX_MERGE_TOKENS = 4;
export const MAX_GREEDY_CHARS = 8;

const HAN_RUN = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+$/;
const HAN_CHAR = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

export function isHan(text) {
  return HAN_RUN.test(text);
}

function makeSegmenter() {
  const Segmenter = typeof Intl !== "undefined" ? Intl.Segmenter : null;
  if (!Segmenter) return null;
  try {
    return new Segmenter("zh", { granularity: "word" });
  } catch {
    return null;
  }
}

function greedyRun(run, hasWord) {
  const tokens = [];
  let i = 0;
  while (i < run.length) {
    const limit = Math.min(MAX_GREEDY_CHARS, run.length - i);
    let matched = "";
    for (let length = limit; length > 1; length -= 1) {
      const candidate = run.slice(i, i + length);
      if (hasWord(candidate)) {
        matched = candidate;
        break;
      }
    }
    if (matched) {
      tokens.push({ text: matched });
      i += matched.length;
    } else {
      tokens.push({ text: run[i] });
      i += 1;
    }
  }
  return tokens;
}

function greedyTokens(text, hasWord) {
  const tokens = [];
  let run = "";

  const flush = () => {
    if (!run) return;
    tokens.push(...greedyRun(run, hasWord));
    run = "";
  };

  for (const ch of text) {
    if (HAN_CHAR.test(ch)) {
      run += ch;
    } else {
      flush();
      tokens.push({ text: ch });
    }
  }
  flush();
  return tokens;
}

function segmentTokens(segmenter, text) {
  const tokens = [];
  for (const part of segmenter.segment(text)) {
    // Firefox reports isWordLike: false for Han runs, so the flag is ignored.
    // Word-ness is decided by the script check below, not by the ICU flag.
    tokens.push({ text: part.segment });
  }
  return tokens;
}

function glueTokens(tokens, hasWord) {
  const result = [];
  let i = 0;

  while (i < tokens.length) {
    const token = tokens[i];

    if (!isHan(token.text)) {
      result.push({ text: token.text, word: false });
      i += 1;
      continue;
    }

    let mergeEnd = -1;
    let mergeText = "";
    let chars = token.text.length;

    for (let j = i + 1; j < Math.min(tokens.length, i + MAX_MERGE_TOKENS); j += 1) {
      const next = tokens[j];
      if (!isHan(next.text)) break;
      chars += next.text.length;
      if (chars > MAX_MERGE_CHARS) break;
      const candidate = tokens
        .slice(i, j + 1)
        .map((item) => item.text)
        .join("");
      if (hasWord(candidate)) {
        mergeEnd = j;
        mergeText = candidate;
      }
    }

    if (mergeEnd > i) {
      result.push({ text: mergeText, word: true });
      i = mergeEnd + 1;
    } else if (isHan(token.text) && token.text.length > 1 && !hasWord(token.text)) {
      // Segmenter can emit runs that are not dictionary words (之初, 一天).
      // Splitting them keeps every glyph answerable from the dictionary.
      for (const ch of token.text) result.push({ text: ch, word: true });
      i += 1;
    } else {
      result.push({ text: token.text, word: isHan(token.text) });
      i += 1;
    }
  }

  return result;
}

export function createTokenizer(headwords) {
  const set = headwords instanceof Set ? headwords : new Set(headwords);
  const segmenter = makeSegmenter();

  const hasWord = (word) => set.has(word);

  return {
    size: set.size,
    hasWord,
    segment(text) {
      if (!text) return [];
      const tokens = segmenter ? segmentTokens(segmenter, text) : greedyTokens(text, hasWord);
      return glueTokens(tokens, hasWord);
    },
  };
}

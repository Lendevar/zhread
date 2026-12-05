/* Upgrades chapter text into clickable word tokens. */

import { createTokenizer } from "./segment.js";
import { loadHeadwords, prefetch } from "./dict.js";
import { closeCard, openCard } from "./card.js";

const TARGETS = [
  ".reader-p",
  ".poem-line",
  ".reader-heading",
  ".reader-table th",
  ".reader-table td",
  ".notes-list li",
].join(", ");

let tokenizerPromise = null;

function getTokenizer() {
  if (!tokenizerPromise) {
    tokenizerPromise = loadHeadwords()
      .then((headwords) => createTokenizer(headwords))
      .catch((error) => {
        tokenizerPromise = null;
        throw error;
      });
  }
  return tokenizerPromise;
}

function spanFor(token) {
  const span = document.createElement("span");
  span.className = "tok";
  span.tabIndex = -1;
  span.dataset.w = token.text;
  span.textContent = token.text;
  return span;
}

function upgradeNode(node, tokenizer) {
  if (node.dataset && node.dataset.tok) return;

  const only = node.childNodes.length === 1 ? node.firstChild : null;
  if (!only || only.nodeType !== Node.TEXT_NODE || !only.data) return;

  const fragment = document.createDocumentFragment();
  for (const token of tokenizer.segment(only.data)) {
    fragment.append(token.word ? spanFor(token) : document.createTextNode(token.text));
  }

  node.replaceChild(fragment, only);
  if (node.dataset) node.dataset.tok = "1";
}

function upgradeAll(root, tokenizer) {
  for (const node of root.querySelectorAll(TARGETS)) {
    upgradeNode(node, tokenizer);
  }
}

function warmDictionary() {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(prefetch, { timeout: 2000 });
  } else {
    window.setTimeout(prefetch, 300);
  }
}

export function mountTokens(root) {
  if (!root) return () => {};

  let disposed = false;

  const onClick = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const span = target.closest(".tok");
    if (!span || !root.contains(span)) return;

    const selection = window.getSelection ? window.getSelection() : null;
    if (selection && !selection.isCollapsed) return;

    const word = span.dataset.w;
    if (word) openCard({ word, anchor: span });
  };

  root.addEventListener("click", onClick);

  getTokenizer()
    .then((tokenizer) => {
      if (disposed) return;
      upgradeAll(root, tokenizer);
      warmDictionary();
    })
    .catch((error) => {
      // No dictionary: the chapter stays plain text, but say so instead of
      // silently ignoring taps.
      console.error("zhread: dictionary failed to load", error);
      if (disposed) return;
      const note = document.createElement("p");
      note.className = "reader-dict-error";
      note.textContent = "Не удалось загрузить словарь. Обновите страницу.";
      root.prepend ? root.prepend(note) : root.insertBefore(note, root.firstChild);
    });

  return () => {
    disposed = true;
    root.removeEventListener("click", onClick);
    closeCard();
  };
}

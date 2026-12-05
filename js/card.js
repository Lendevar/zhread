/* Word card behaviour: popover on desktop, bottom sheet on phones. */

import { breakdown, lookup, traditional } from "./dict.js";
import { createCard, setBody, setHead, setStatus, setTraditional } from "./card-content.js";

const DESKTOP = "(min-width: 640px)";
const GAP = 8;
const MARGIN = 12;

let card = null;
let anchor = null;
let stack = [];
let current = "";
let requestId = 0;
let detach = null;

export function isOpen() {
  return Boolean(card);
}

function closeSettingsPanel() {
  const header = document.querySelector("#app-header");
  const toggle = document.querySelector("#reader-tools-toggle");
  if (!header || !header.classList.contains("is-settings-open")) return;
  header.classList.remove("is-settings-open");
  if (toggle) toggle.setAttribute("aria-expanded", "false");
}

function isDesktop() {
  return typeof window.matchMedia === "function" && window.matchMedia(DESKTOP).matches;
}

function place() {
  if (!card) return;

  if (!isDesktop()) {
    card.classList.add("is-sheet");
    card.style.left = "";
    card.style.top = "";
    card.style.maxHeight = "";
    return;
  }

  card.classList.remove("is-sheet");

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const rect = anchor && anchor.isConnected ? anchor.getBoundingClientRect() : null;

  if (!rect) {
    card.style.left = `${MARGIN}px`;
    card.style.top = `${MARGIN}px`;
    card.style.maxHeight = "";
    return;
  }

  const width = card.offsetWidth;
  const height = card.offsetHeight;

  let left = rect.left + rect.width / 2 - width / 2;
  left = Math.min(Math.max(MARGIN, left), viewportWidth - width - MARGIN);

  let top = rect.bottom + GAP;
  let maxHeight = "";

  if (top + height > viewportHeight - MARGIN) {
    const above = rect.top - GAP - height;
    if (above >= MARGIN) {
      top = above;
    } else {
      top = MARGIN;
      maxHeight = `${Math.max(160, rect.top - GAP - MARGIN)}px`;
    }
  }

  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
  card.style.maxHeight = maxHeight;
}

async function fill(word) {
  const id = (requestId += 1);
  current = word;
  if (!card) return;

  setHead(card, { word, canGoBack: stack.length > 0 });
  setStatus(card, "Загрузка словаря…");
  place();

  let entry;
  let parts;
  try {
    [entry, parts] = await Promise.all([lookup(word), breakdown(word)]);
  } catch (error) {
    console.warn("zhread: dictionary lookup failed", word, error);
    if (id !== requestId || !card) return;
    setStatus(card, "Словарь недоступен. Проверьте соединение.", () => fill(word));
    return;
  }

  if (id !== requestId || !card) return;
  setBody(card, entry, parts);
  place();

  traditional(word).then((value) => {
    if (!value || id !== requestId || !card) return;
    setTraditional(card, value);
    place();
  });
}

function focusAnchor(target) {
  if (target && target.isConnected && typeof target.focus === "function") {
    target.focus({ preventScroll: true });
  }
}

export function closeCard() {
  if (!card) return;
  const previousAnchor = anchor;
  if (detach) detach();
  detach = null;
  card.remove();
  card = null;
  anchor = null;
  stack = [];
  current = "";
  requestId += 1;
  if (previousAnchor) focusAnchor(previousAnchor);
}

function onPointerDown(event) {
  if (!card || card.contains(event.target)) return;
  if (anchor && anchor.contains(event.target)) return;
  closeCard();
}

function onKeyDown(event) {
  if (event.key !== "Escape") return;
  event.stopPropagation();
  closeCard();
}

function onScroll(event) {
  if (!card) return;
  const target = event.target;
  if (target instanceof Node && card.contains(target)) return;
  closeCard();
}

function bindGlobalListeners() {
  const controller = new AbortController();
  const shared = { capture: true, signal: controller.signal };
  document.addEventListener("pointerdown", onPointerDown, shared);
  document.addEventListener("keydown", onKeyDown, shared);
  window.addEventListener("scroll", onScroll, shared);
  window.addEventListener("resize", place, { signal: controller.signal });
  return () => controller.abort();
}

function onCardClick(event) {
  const target = event.target instanceof Element ? event.target.closest(".word-card-char") : null;
  if (!target || target.disabled) return;
  const ch = target.dataset.ch;
  if (!ch || ch === current) return;
  stack.push(current);
  fill(ch);
}

function goBack() {
  if (!stack.length) return;
  const word = stack.pop();
  fill(word);
}

export function openCard({ word, anchor: nextAnchor } = {}) {
  if (!word || !nextAnchor) return;

  if (card && current === word) return;

  closeSettingsPanel();

  if (card) {
    anchor = nextAnchor;
    stack = [];
    fill(word);
    return;
  }

  anchor = nextAnchor;
  stack = [];
  card = createCard({
    modal: !isDesktop(),
    onBack: goBack,
    onClose: () => closeCard(),
  });
  card.addEventListener("click", onCardClick);
  document.body.append(card);
  detach = bindGlobalListeners();

  fill(word);
  place();
  card.focus({ preventScroll: true });
}

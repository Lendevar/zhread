/* Word card markup: header, readings, character breakdown. */

import { el } from "./ui.js";
import { cardAttribution } from "./credits.js";

function readingsBlock(entry) {
  if (entry.missing) {
    return el(
      "p",
      { class: "word-card-note" },
      "Нет статьи в словаре — смотрите разбор по иероглифам.",
    );
  }

  return el(
    "ul",
    { class: "word-card-readings" },
    ...entry.readings.map((reading) =>
      el(
        "li",
        { class: "word-card-reading" },
        el("span", { class: "word-card-pinyin" }, reading.pinyin),
        reading.defs.length
          ? el(
              "ul",
              { class: "word-card-defs" },
              ...reading.defs.map((def) => el("li", {}, def)),
            )
          : null,
      ),
    ),
  );
}

function breakdownBlock(word, parts) {
  if (Array.from(word).length < 2) return null;

  return el(
    "div",
    { class: "word-card-breakdown" },
    el("h3", { class: "word-card-subhead" }, "По иероглифам"),
    el(
      "div",
      { class: "word-card-chars" },
      ...parts.map((part) =>
        el(
          "button",
          {
            class: `word-card-char${part.missing ? " is-missing" : ""}`,
            type: "button",
            dataset: { ch: part.ch },
            disabled: part.missing,
          },
          el("span", { class: "word-card-char-han", lang: "zh-Hans" }, part.ch),
          el("span", { class: "word-card-char-pinyin" }, part.pinyin || "—"),
          part.defs.length
            ? el("span", { class: "word-card-char-def" }, part.defs.join("; "))
            : null,
        ),
      ),
    ),
  );
}

function statusBlock(message, onRetry) {
  return el(
    "div",
    { class: "word-card-status", "aria-live": "polite" },
    el("p", {}, message),
    onRetry
      ? el("button", { class: "word-card-retry", type: "button", onClick: onRetry }, "Повторить")
      : null,
  );
}

export function createCard({ modal = false, onBack, onClose } = {}) {
  const back = el(
    "button",
    { class: "word-card-back", type: "button", hidden: true, onClick: onBack },
    "← к слову",
  );
  const close = el(
    "button",
    { class: "word-card-close", type: "button", "aria-label": "Закрыть карточку" },
    "×",
  );
  close.addEventListener("click", () => onClose());

  const node = el(
    "div",
    {
      class: "word-card",
      role: "dialog",
      "aria-modal": modal ? "true" : "false",
      "aria-label": "Словарная статья",
      tabindex: "-1",
    },
    el(
      "div",
      { class: "word-card-head" },
      el(
        "div",
        { class: "word-card-title" },
        el("span", { class: "word-card-han", lang: "zh-Hans" }),
        el("span", { class: "word-card-trad", lang: "zh-Hant", hidden: true }),
      ),
      back,
      close,
    ),
    el("div", { class: "word-card-body" }),
  );

  return node;
}

export function setHead(card, { word, canGoBack }) {
  card.querySelector(".word-card-han").textContent = word;
  card.querySelector(".word-card-back").hidden = !canGoBack;
  const trad = card.querySelector(".word-card-trad");
  trad.textContent = "";
  trad.hidden = true;
}

export function setTraditional(card, value) {
  const trad = card.querySelector(".word-card-trad");
  if (!value) return;
  trad.textContent = value;
  trad.hidden = false;
}

export function setBody(card, entry, parts) {
  const body = card.querySelector(".word-card-body");
  const nodes = [readingsBlock(entry)];
  const breakdown = breakdownBlock(entry.headword, parts);
  if (breakdown) nodes.push(breakdown);
  nodes.push(cardAttribution());
  body.replaceChildren(...nodes);
  body.scrollTop = 0;
}

export function setStatus(card, message, onRetry) {
  card.querySelector(".word-card-body").replaceChildren(statusBlock(message, onRetry));
}

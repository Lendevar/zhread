/* Source and licence notes: Wikisource texts and the CC-CEDICT dictionary. */

export const CC_BY_SA = {
  label: "CC BY-SA 4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/deed.ru",
};

export const WIKISOURCE_URL = "https://zh.wikisource.org/";
export const CEDICT_URL = "https://www.mdbg.net/chinese/dictionary?page=cc-cedict";

export const TEXT_LICENSE = "общественное достояние";
export const TRANSCRIPTION_LICENSE = "CC BY-SA 4.0";

export function sourcePageUrl(source, sourcePage) {
  if (source) return source;
  if (sourcePage) return `${WIKISOURCE_URL}wiki/${encodeURIComponent(sourcePage)}`;
  return WIKISOURCE_URL;
}

function link(href, label, className = "") {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.textContent = label;
  anchor.rel = "noopener noreferrer";
  anchor.target = "_blank";
  if (className) anchor.className = className;
  return anchor;
}

function line(className, ...parts) {
  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.append(...parts);
  return paragraph;
}

/**
 * Attribution required by the Wikimedia terms of use: a link to the reused
 * page, the licence of the transcription, and a note that it was modified.
 */
export function wikisourceNote({ source, source_page: sourcePage, revid } = {}, title = "") {
  const label = sourcePage || title || "Викитека";
  const parts = [
    document.createTextNode("Источник: "),
    link(sourcePageUrl(source, sourcePage), `Викитека · ${label}`),
    document.createTextNode(
      ` · текст в общественном достоянии · транскрипция и примечания — ${TRANSCRIPTION_LICENSE}`,
    ),
  ];
  if (revid) parts.push(document.createTextNode(` · ред. ${revid}`));
  parts.push(document.createTextNode(" · текст очищен и разбит на главы"));
  return line("source-note", ...parts);
}

export function cedictNote(className = "source-note") {
  return line(
    className,
    document.createTextNode("Словарь: "),
    link(CEDICT_URL, "CC-CEDICT"),
    document.createTextNode(
      `, лицензия ${CC_BY_SA.label}, атрибуция MDBG; пиньинь с диакритикой, определения сокращены, данные разбиты на части`,
    ),
  );
}

export function cardAttribution() {
  const note = document.createElement("p");
  note.className = "word-card-source";
  note.append(
    document.createTextNode("CC-CEDICT · "),
    link(CC_BY_SA.url, CC_BY_SA.label),
  );
  return note;
}

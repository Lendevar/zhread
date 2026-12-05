import { el, emptyState, errorView } from "./ui.js";
import { loadCatalog, findText, findCategory, displaySubtitle, formatNumber } from "./data.js";
import { getProgress, getReadChapters } from "./store.js";
import { wikisourceNote } from "./credits.js";

function chapterRow(text, chapter, index, isRead) {
  return el(
    "li",
    { class: "chapter-row" },
    el(
      "a",
      {
        class: `chapter-link${isRead ? " is-read" : ""}`,
        href: `#/r/${encodeURIComponent(text.id)}/${encodeURIComponent(chapter.id)}`,
      },
      el("span", { class: "chapter-index" }, String(index + 1).padStart(2, "0")),
      el(
        "span",
        { class: "chapter-body" },
        el("span", { class: "chapter-title", lang: "zh-Hans" }, chapter.title || `Глава ${chapter.id}`),
      ),
      el("span", { class: "chapter-chars" }, `${formatNumber(chapter.chars)} зн.`),
    ),
  );
}

export async function renderText({ id = "" } = {}) {
  const catalog = await loadCatalog();
  const text = findText(catalog, id);

  if (!text) {
    return {
      title: "Текст не найден",
      node: errorView({
        title: "Текст не найден",
        message: `Текст «${id}» отсутствует в каталоге.`,
        hint: "Вернитесь в каталог и выберите другой текст.",
        retry: () => {
          location.hash = "#/";
        },
        retryLabel: "В каталог",
      }),
    };
  }

  const category = findCategory(catalog, text.category);
  const chapters = text.chapters || [];
  const subtitle = displaySubtitle(text);
  const backHref = category ? `#/c/${encodeURIComponent(category.id)}` : "#/";
  const meta = [
    category ? category.title_ru || category.title : "",
    `${chapters.length} гл.`,
    `${formatNumber(text.chars)} иероглифов`,
  ]
    .filter(Boolean)
    .join(" · ");

  const [progress, readChapters] = await Promise.all([
    getProgress(text.id),
    getReadChapters(text.id),
  ]);
  const readSet = new Set(readChapters);
  const resumeChapter = progress ? chapters.find((item) => item.id === progress.chapterId) : null;
  const resume = resumeChapter
    ? el(
        "a",
        { class: "text-resume", href: `#/r/${encodeURIComponent(text.id)}/${encodeURIComponent(resumeChapter.id)}` },
        el("span", { class: "text-resume-label" }, "Продолжить"),
        el("span", { class: "text-resume-title", lang: "zh-Hans" }, resumeChapter.title || `Глава ${resumeChapter.id}`),
        el("span", { class: "text-resume-percent" }, `${Math.round((progress.scrollRatio || 0) * 100)}%`),
      )
    : null;

  const node = el(
    "article",
    { class: "text-page" },
    el("a", { class: "back-link", href: backHref }, "← Каталог"),
    el(
      "header",
      { class: "text-head" },
      el("h1", { lang: "zh-Hans" }, text.title),
      subtitle ? el("p", { class: "text-subtitle" }, subtitle) : null,
      el("p", { class: "text-meta" }, meta),
      text.author_ru
        ? el("p", { class: "text-meta" }, text.author_ru + (text.dynasty ? ` · ${text.dynasty}` : ""))
        : null,
      wikisourceNote({ source: text.source, source_page: text.title }, text.title),
    ),
    resume,
    chapters.length
      ? el(
          "ol",
          { class: "chapter-list" },
          ...chapters.map((chapter, index) => chapterRow(text, chapter, index, readSet.has(chapter.id))),
        )
      : emptyState("В тексте нет глав."),
  );

  return { title: text.title, node };
}

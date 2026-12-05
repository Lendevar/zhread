import { el, emptyState } from "./ui.js";
import { loadCatalog, findCategory, displaySubtitle, formatNumber } from "./data.js";
import { listProgress } from "./store.js";

function matches(text, query) {
  if (!query) return true;
  const haystack = [
    text.title,
    text.title_ru,
    text.title_en,
    text.author,
    text.author_ru,
    text.dynasty,
    text.description_ru,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function categoryChip(label, href, count, active) {
  return el(
    "a",
    {
      class: "chip",
      href,
      "aria-current": active ? "page" : null,
    },
    label,
    el("span", { class: "chip-count" }, String(count)),
  );
}

function textCard(text, catalog, progress) {
  const subtitle = displaySubtitle(text);
  const category = findCategory(catalog, text.category);
  const chapters = text.chapter_count ?? (text.chapters || []).length;
  const resumeChapter = progress
    ? (text.chapters || []).find((item) => item.id === progress.chapterId)
    : null;

  const resume = resumeChapter
    ? el(
        "a",
        {
          class: "text-card-resume",
          href: `#/r/${encodeURIComponent(text.id)}/${encodeURIComponent(resumeChapter.id)}`,
        },
        el("span", { class: "text-card-resume-label" }, "Продолжить"),
        el("span", { class: "text-card-resume-title", lang: "zh-Hans" }, resumeChapter.title || `Глава ${resumeChapter.id}`),
        el("span", { class: "text-card-resume-percent" }, `${Math.round((progress.scrollRatio || 0) * 100)}%`),
      )
    : null;

  return el(
    "div",
    { class: "text-card" },
    el(
      "a",
      { class: "text-card-main", href: `#/t/${encodeURIComponent(text.id)}` },
      el("h2", { class: "text-card-title", lang: "zh-Hans" }, text.title),
      subtitle ? el("p", { class: "text-card-subtitle" }, subtitle) : null,
      el("p", { class: "text-card-meta" }, `${chapters} гл. · ${formatNumber(text.chars)} иероглифов`),
      el(
        "div",
        { class: "text-card-footer" },
        el("span", { class: "text-card-category" }, category ? category.title_ru || category.title : "Без категории"),
        text.author_ru ? el("span", {}, text.author_ru) : null,
      ),
    ),
    resume,
  );
}

export async function renderLibrary({ category = "" } = {}) {
  const catalog = await loadCatalog();
  const categories = catalog.categories || [];
  const texts = catalog.texts || [];
  const active = categories.some((item) => item.id === category) ? category : "";
  const progressById = new Map(
    (await listProgress()).map((record) => [record.textId, record]),
  );

  const search = el("input", {
    class: "search-input",
    type: "search",
    placeholder: "Поиск: название, автор, династия",
    "aria-label": "Поиск текстов",
    autocomplete: "off",
  });

  const count = el("p", { class: "results-count", "aria-live": "polite" });
  const list = el("div", { class: "text-list" });

  const chips = el("nav", { class: "category-chips", "aria-label": "Категории" });
  chips.append(categoryChip("Все", "#/", texts.length, !active));
  for (const item of categories) {
    const total = texts.filter((text) => text.category === item.id).length;
    chips.append(
      categoryChip(
        item.title_ru || item.title,
        `#/c/${encodeURIComponent(item.id)}`,
        total,
        item.id === active,
      ),
    );
  }

  function renderList() {
    const query = search.value.trim().toLowerCase();
    const visible = texts.filter(
      (text) => (!active || text.category === active) && matches(text, query),
    );

    list.replaceChildren();
    if (!visible.length) {
      list.append(
        emptyState("Ничего не найдено.", "Измените запрос или выберите другую категорию."),
      );
    } else {
      for (const text of visible) list.append(textCard(text, catalog, progressById.get(text.id)));
    }
    count.textContent = query ? `Найдено: ${visible.length}` : `Текстов: ${visible.length}`;
  }

  search.addEventListener("input", renderList);
  renderList();

  const node = el(
    "section",
    { class: "library" },
    el(
      "div",
      { class: "hero" },
      el("p", { class: "eyebrow" }, "Чтение"),
      el("h1", {}, "Китайская классика"),
      el("p", { class: "hero-meta" }, `${texts.length} текстов · ${categories.length} категорий`),
      search,
      chips,
    ),
    el("div", { class: "results-bar" }, count),
    list,
  );

  return { title: "Чтение", node };
}

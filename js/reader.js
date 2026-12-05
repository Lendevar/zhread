import { el, emptyState, errorView } from "./ui.js";
import { loadCatalog, findText, chapterUrl } from "./data.js";
import {
  FONTS,
  FONT_SCALES,
  THEMES,
  getCurrentSettings,
  stepFontScale,
  updateSetting,
} from "./settings.js";
import { getProgress, markRead, saveProgress } from "./store.js";
import { mountTokens } from "./reader-tokens.js";
import { wikisourceNote } from "./credits.js";

function backToText(text, label = "← К списку глав") {
  return el("a", { class: "back-link", href: `#/t/${encodeURIComponent(text.id)}` }, label);
}

function renderTable(block) {
  const rows = Array.isArray(block.rows) ? block.rows : [];
  if (!rows.length) return null;

  const [head, ...body] = rows;
  return el(
    "div",
    { class: "reader-table-wrap" },
    el(
      "table",
      { class: "reader-table", lang: "zh-Hans" },
      el(
        "thead",
        {},
        el("tr", {}, ...head.map((cell) => el("th", { scope: "col" }, String(cell)))),
      ),
      el(
        "tbody",
        {},
        ...body.map((row) => el("tr", {}, ...row.map((cell) => el("td", {}, String(cell))))),
      ),
    ),
  );
}

function renderBlock(block) {
  if (!block || typeof block !== "object") return null;

  switch (block.type) {
    case "heading":
      return el("h2", { class: "reader-heading", lang: "zh-Hans" }, block.text || "");
    case "poem":
      return el(
        "div",
        { class: "reader-poem", lang: "zh-Hans" },
        ...(block.lines || []).map((line) => el("p", { class: "poem-line" }, line)),
      );
    case "table":
      return renderTable(block);
    case "p":
      return el("p", { class: "reader-p", lang: "zh-Hans" }, block.text || "");
    default:
      return block.text
        ? el("p", { class: "reader-p", lang: "zh-Hans" }, block.text)
        : null;
  }
}

function renderNotes(notes) {
  if (!Array.isArray(notes) || !notes.length) return null;

  return el(
    "details",
    { class: "reader-notes" },
    el("summary", {}, `Примечания · ${notes.length}`),
    el(
      "ol",
      { class: "notes-list" },
      ...notes.map((note) => el("li", { lang: "zh-Hans" }, note)),
    ),
  );
}

function selectField(label, options, value, onChange) {
  const select = el(
    "select",
    { class: "reader-select" },
    ...options.map((item) =>
      el("option", { value: item.id, selected: item.id === value }, item.label),
    ),
  );
  select.addEventListener("change", () => onChange(select.value));
  return el("label", { class: "reader-field" }, el("span", {}, label), select);
}

function settingsBar() {
  const settings = getCurrentSettings();
  const scaleLabel = el("span", { class: "reader-size-value" }, `${Math.round(settings.fontScale * 100)}%`);

  function applyScale(scale) {
    scaleLabel.textContent = `${Math.round(scale * 100)}%`;
    updateSetting("fontScale", scale);
  }

  const smaller = el(
    "button",
    {
      class: "reader-size-btn",
      type: "button",
      "aria-label": "Уменьшить шрифт",
      onClick: () => applyScale(stepFontScale(-1)),
    },
    "A−",
  );
  const larger = el(
    "button",
    {
      class: "reader-size-btn",
      type: "button",
      "aria-label": "Увеличить шрифт",
      onClick: () => applyScale(stepFontScale(1)),
    },
    "A+",
  );

  return el(
    "div",
    { class: "reader-settings", role: "group", "aria-label": "Настройки чтения" },
    selectField("Тема", THEMES, settings.theme, (value) => updateSetting("theme", value)),
    selectField("Шрифт", FONTS, settings.fontFamily, (value) => updateSetting("fontFamily", value)),
    el(
      "div",
      { class: "reader-size" },
      el("span", { class: "reader-field-label" }, "Размер"),
      smaller,
      scaleLabel,
      larger,
    ),
  );
}

function mountSettings(bar) {
  const header = document.querySelector("#app-header");
  const tools = document.querySelector("#reader-tools");
  const toggle = document.querySelector("#reader-tools-toggle");
  if (!header || !tools || !toggle) return () => {};

  const onToggle = () => {
    const open = header.classList.toggle("is-settings-open");
    toggle.setAttribute("aria-expanded", String(open));
  };

  tools.replaceChildren(bar);
  tools.hidden = false;
  toggle.hidden = false;
  header.classList.remove("is-hidden");
  header.classList.add("is-reading");
  toggle.addEventListener("click", onToggle);

  return () => {
    toggle.removeEventListener("click", onToggle);
    header.classList.remove("is-reading", "is-settings-open", "is-hidden");
    toggle.setAttribute("aria-expanded", "false");
    toggle.hidden = true;
    tools.hidden = true;
    tools.replaceChildren();
  };
}

function navLink(label, href) {
  return href
    ? el("a", { class: "reader-nav-btn", href }, label)
    : el("span", { class: "reader-nav-btn is-disabled", "aria-disabled": "true" }, label);
}

function nextLink(text, chapter, href) {
  return el(
    "a",
    {
      class: "reader-nav-btn",
      href,
      onClick: (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        markRead(text.id, chapter.id).finally(() => {
          location.hash = href;
        });
      },
    },
    "Следующая →",
  );
}

function missingText(id) {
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

function missingChapter(text, chapter) {
  return {
    title: "Глава не найдена",
    node: errorView({
      title: "Глава не найдена",
      message: `Главы «${chapter}» нет в тексте «${text.title}».`,
      hint: "Вернитесь к списку глав и выберите другую.",
      retry: () => {
        location.hash = `#/t/${encodeURIComponent(text.id)}`;
      },
      retryLabel: "К главам",
    }),
  };
}

function scrollRatio() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return 1;
  return Math.min(1, Math.max(0, window.scrollY / max));
}

function trackProgress(textId, chapterId, initialRatio) {
  let timer = null;
  let disposed = false;
  let marked = false;
  let userScrolled = false;

  const save = () => {
    if (!disposed) saveProgress({ textId, chapterId, scrollRatio: scrollRatio() });
  };

  const markOnce = () => {
    if (marked || disposed) return;
    marked = true;
    markRead(textId, chapterId);
  };

  const maybeMark = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 8 || window.scrollY >= max - 8) markOnce();
  };

  const onScroll = () => {
    userScrolled = true;
    maybeMark();
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, 400);
  };

  const restore = () => {
    if (disposed || userScrolled || initialRatio <= 0) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max > 0) window.scrollTo(0, Math.round(max * initialRatio));
  };

  window.addEventListener("scroll", onScroll, { passive: true });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (disposed) return;
      restore();
      save();
      maybeMark();
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) restore();
    });
  }

  return () => {
    disposed = true;
    window.removeEventListener("scroll", onScroll);
    if (timer) clearTimeout(timer);
  };
}

export async function renderReader({ id = "", chapter = "" } = {}) {
  const catalog = await loadCatalog();
  const text = findText(catalog, id);

  if (!text) return missingText(id);

  const chapters = text.chapters || [];
  const index = chapters.findIndex((item) => item.id === chapter);

  if (index < 0) return missingChapter(text, chapter);

  const meta = chapters[index];
  let data;
  let progress = null;

  try {
    const [response, savedProgress] = await Promise.all([
      fetch(chapterUrl(text, meta), { cache: "no-cache" }),
      getProgress(text.id),
    ]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
    progress = savedProgress;
  } catch (error) {
    return {
      title: meta.title || "Глава",
      node: errorView({
        title: "Не удалось загрузить главу",
        message: "Файл главы недоступен.",
        detail: error instanceof Error ? error.message : String(error),
        hint: "Проверьте соединение и повторите.",
        retry: () => {
          location.reload();
        },
        retryLabel: "Повторить",
      }),
    };
  }

  const blocks = Array.isArray(data.blocks) ? data.blocks : [];
  const prev = chapters[index - 1];
  const next = chapters[index + 1];
  const base = `#/r/${encodeURIComponent(text.id)}`;
  const title = data.title || meta.title || `Глава ${meta.id}`;
  const initialRatio =
    progress && progress.chapterId === chapter ? progress.scrollRatio || 0 : 0;

  const node = el(
    "article",
    { class: "reader" },
    backToText(text),
    el(
      "header",
      { class: "reader-head" },
      el("h1", { class: "reader-title", lang: "zh-Hans" }, title),
      el(
        "p",
        { class: "reader-meta" },
        `${index + 1} из ${chapters.length} · ${meta.chars || data.chars || 0} зн.`,
      ),
    ),
    blocks.length
      ? el("div", { class: "reader-blocks" }, ...blocks.map(renderBlock))
      : emptyState("Глава пуста."),
    renderNotes(data.notes),
    el(
      "nav",
      { class: "reader-nav", "aria-label": "Главы" },
      navLink("← Предыдущая", prev ? `${base}/${encodeURIComponent(prev.id)}` : ""),
      next
        ? nextLink(text, meta, `${base}/${encodeURIComponent(next.id)}`)
        : navLink("Следующая →", ""),
    ),
    wikisourceNote(
      { source: data.source, source_page: data.source_page, revid: data.revid },
      data.source_page || title,
    ),
  );

  const cleanupSettings = mountSettings(settingsBar());
  const cleanupProgress = trackProgress(text.id, meta.id, initialRatio);
  const cleanupTokens = mountTokens(node);

  return {
    title,
    node,
    cleanup: () => {
      cleanupTokens();
      cleanupProgress();
      cleanupSettings();
    },
  };
}

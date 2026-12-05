/* About page: sources, licences and what was changed. */

import { el } from "./ui.js";
import { loadCatalog, findCategory } from "./data.js";
import { CC_BY_SA, CEDICT_URL, wikisourceNote } from "./credits.js";

const CONTACT = "lendevar@gmail.com";

function section(title, ...children) {
  return el("section", { class: "about-section" }, el("h2", {}, title), ...children);
}

function textRow(text) {
  const meta = [text.author_ru || text.author, text.dynasty].filter(Boolean).join(", ");
  return el(
    "li",
    { class: "about-text" },
    el("span", { class: "about-text-title", lang: "zh-Hans" }, text.title),
    text.title_ru ? el("span", { class: "about-text-ru" }, ` — ${text.title_ru}`) : null,
    meta ? el("span", { class: "about-text-meta" }, ` · ${meta}`) : null,
    wikisourceNote({ source: text.source, source_page: text.title }, text.title),
  );
}

export async function renderAbout() {
  const catalog = await loadCatalog();
  const texts = catalog.texts || [];

  const rows = texts.map((text) => ({
    text,
    category: findCategory(catalog, text.category),
  }));

  const node = el(
    "article",
    { class: "about" },
    el("a", { class: "back-link", href: "#/" }, "← В каталог"),
    el("h1", {}, "О проекте"),
    el(
      "p",
      { class: "about-lead" },
      "Zhread — читалка китайской классики: текст, словарь по нажатию на слово и тренажёры. Работает без сборки, интерфейс на русском, определения словаря на английском.",
    ),

    section(
      "Тексты",
      el(
        "p",
        {},
        "Китайские тексты взяты из Викитеки (zh.wikisource.org). Сами произведения находятся в общественном достоянии. Транскрипция, пунктуация и примечания участников Викитеки распространяются по лицензии ",
        el("a", { href: CC_BY_SA.url, target: "_blank", rel: "noopener noreferrer" }, CC_BY_SA.label),
        ".",
      ),
      el(
        "p",
        {},
        "Что изменено: снята служебная разметка и навигация, текст разбит на главы и сохранён в JSON, иероглифы приведены к упрощённым, комментарии «〈…〉» вынесены в примечания.",
      ),
      el(
        "ul",
        { class: "about-list" },
        ...rows.map(({ text, category }) =>
          el(
            "li",
            { class: "about-text" },
            el("span", { class: "about-text-title", lang: "zh-Hans" }, text.title),
            text.title_ru ? el("span", { class: "about-text-ru" }, ` — ${text.title_ru}`) : null,
            category ? el("span", { class: "about-text-meta" }, ` · ${category.title_ru || category.title}`) : null,
            text.author_ru || text.author
              ? el("span", { class: "about-text-meta" }, ` · ${text.author_ru || text.author}`)
              : null,
            wikisourceNote({ source: text.source, source_page: text.title }, text.title),
          ),
        ),
      ),
    ),

    section(
      "Словарь",
      el(
        "p",
        {},
        "Пиньинь и определения слов взяты из ",
        el("a", { href: CEDICT_URL, target: "_blank", rel: "noopener noreferrer" }, "CC-CEDICT"),
        " — открытого китайско-английского словаря, лицензия ",
        el("a", { href: CC_BY_SA.url, target: "_blank", rel: "noopener noreferrer" }, CC_BY_SA.label),
        ". Атрибуция: CC-CEDICT, издатель MDBG.",
      ),
      el(
        "p",
        {},
        "Что изменено: пиньинь переведён в диакритику, определения сокращены до шести на чтение, данные разбиты на части по первому иероглифу, добавлен корпусный лексикон. Производные данные словаря распространяются по той же лицензии ",
        el("a", { href: CC_BY_SA.url, target: "_blank", rel: "noopener noreferrer" }, CC_BY_SA.label),
        ".",
      ),
    ),

    section(
      "Списки HSK",
      el(
        "p",
        {},
        "Уровни HSK 3.0 (2025) собраны из открытых наборов ",
        el(
          "a",
          { href: "https://github.com/bezlant/hsk-3-vocabulary", target: "_blank", rel: "noopener noreferrer" },
          "bezlant/hsk-3-vocabulary",
        ),
        " (",
        el("a", { href: CC_BY_SA.url, target: "_blank", rel: "noopener noreferrer" }, CC_BY_SA.label),
        ") и ",
        el(
          "a",
          { href: "https://github.com/krmanik/HSK-3.0", target: "_blank", rel: "noopener noreferrer" },
          "krmanik/HSK-3.0",
        ),
        ", которые опираются на официальный стандарт «国际中文教育中文水平等级标准» и на CC-CEDICT. Списки пока не показаны в интерфейсе.",
      ),
    ),

    section(
      "Код",
      el(
        "p",
        {},
        "Код приложения написан на ванильном HTML, CSS и JavaScript без сторонних библиотек и распространяется по лицензии ",
        el(
          "a",
          { href: "https://opensource.org/license/mit", target: "_blank", rel: "noopener noreferrer" },
          "MIT",
        ),
        ". Полный текст — в файле ",
        el("code", {}, "LICENSE"),
        " в репозитории проекта.",
      ),
      el(
        "p",
        {},
        "Лицензия MIT относится только к коду. Тексты, словарные данные и списки HSK лицензируются отдельно — см. разделы выше.",
      ),
    ),

    section(
      "Шрифты",
      el(
        "p",
        {},
        "Noto Serif SC, Noto Sans SC, Ma Shan Zheng и ZCOOL XiaoWei загружаются с Google Fonts и распространяются по SIL Open Font License.",
      ),
    ),

    section(
      "Правообладателям",
      el(
        "p",
        {},
        "Если вы считаете, что какой-то материал использован неправомерно, напишите на ",
        el("a", { href: `mailto:${CONTACT}` }, CONTACT),
        " — спорный текст или словарная статья будут убраны после проверки.",
      ),
    ),

    el("p", { class: "about-fineprint" }, `Данные собраны ${catalog.generated || "—"}.`),
  );

  return { title: "О проекте", node };
}

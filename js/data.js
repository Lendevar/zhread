/* Catalog loading and lookup helpers. */
const CATALOG_URL = "./data/catalog.json";

let cached = null;
let pending = null;

export function loadCatalog() {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;

  pending = fetch(CATALOG_URL, { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((data) => {
      if (!data || !Array.isArray(data.texts)) {
        throw new Error("Некорректный catalog.json: нет массива texts");
      }
      cached = data;
      return data;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
}

export function findCategory(catalog, id) {
  return (catalog.categories || []).find((item) => item.id === id) || null;
}

export function findText(catalog, id) {
  return (catalog.texts || []).find((item) => item.id === id) || null;
}

export function chapterUrl(text, chapter) {
  return `./data/${chapter.file}`;
}

export function displaySubtitle(text) {
  return text.title_ru || text.title_en || "";
}

export function formatNumber(value) {
  return new Intl.NumberFormat("ru-RU").format(Number(value) || 0);
}

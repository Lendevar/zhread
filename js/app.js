import { renderLibrary } from "./library.js";
import { renderText } from "./text.js";
import { renderReader } from "./reader.js";
import { renderAbout } from "./about.js";
import { errorView } from "./ui.js";
import { registerServiceWorker } from "./pwa.js";
import { initSettings } from "./settings.js";
import { initHeader } from "./header.js";

const root = document.querySelector("#app");

const routes = [
  { pattern: /^\/?$/, view: renderLibrary },
  { pattern: /^\/c\/([^/]+)$/, view: renderLibrary, param: "category" },
  { pattern: /^\/t\/([^/]+)$/, view: renderText, param: "id" },
  { pattern: /^\/r\/([^/]+)\/([^/]+)$/, view: renderReader, params: ["id", "chapter"] },
  { pattern: /^\/about\/?$/, view: renderAbout },
];

function parseRoute() {
  const raw = location.hash.replace(/^#/, "");
  const path = raw.split("?")[0] || "/";

  for (const route of routes) {
    const match = path.match(route.pattern);
    if (!match) continue;
    const names = route.params || (route.param ? [route.param] : []);
    try {
      const params = {};
      names.forEach((name, index) => {
        params[name] = decodeURIComponent(match[index + 1]);
      });
      return { view: route.view, params };
    } catch {
      return { view: notFound, params: {} };
    }
  }

  return { view: notFound, params: {} };
}

function notFound() {
  return {
    title: "Страница не найдена",
    node: errorView({
      title: "Страница не найдена",
      message: "Такого адреса нет.",
      hint: "Вернитесь в каталог.",
      retry: () => {
        location.hash = "#/";
      },
      retryLabel: "В каталог",
    }),
  };
}

let renderToken = 0;
let activeCleanup = null;

async function render() {
  const token = ++renderToken;
  const { view, params } = parseRoute();
  root.setAttribute("aria-busy", "true");

  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  try {
    const result = await view(params);
    if (token !== renderToken) return;
    activeCleanup = typeof result.cleanup === "function" ? result.cleanup : null;
    document.title = result.title ? `${result.title} — Zhread` : "Zhread";
    root.replaceChildren(result.node);
    window.scrollTo(0, 0);
  } catch (error) {
    if (token !== renderToken) return;
    root.replaceChildren(
      errorView({
        title: "Не удалось загрузить данные",
        message: "Каталог недоступен.",
        detail: error instanceof Error ? error.message : String(error),
        hint: "Проверьте соединение и повторите.",
        retry: render,
      }),
    );
  } finally {
    if (token === renderToken) root.removeAttribute("aria-busy");
  }
}

window.addEventListener("hashchange", render);

initSettings().then(() => {
  initHeader();
  render();
  registerServiceWorker();
});

/* Small DOM helpers. No innerHTML for catalog data. */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") {
      node.className = value;
    } else if (key === "text") {
      node.textContent = value;
    } else if (key === "dataset") {
      Object.assign(node.dataset, value);
    } else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      node.setAttribute(key, "");
    } else {
      node.setAttribute(key, String(value));
    }
  }

  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }

  return node;
}

export function emptyState(message, hint = "") {
  return el(
    "div",
    { class: "empty-state" },
    el("p", {}, message),
    hint ? el("p", { class: "empty-hint" }, hint) : null,
  );
}

export function errorView({
  title = "Ошибка",
  message = "Что-то пошло не так.",
  detail = "",
  hint = "",
  retry = null,
  retryLabel = "Повторить",
} = {}) {
  return el(
    "section",
    { class: "error-panel", role: "alert" },
    el("h1", { class: "error-title" }, title),
    el("p", { class: "error-message" }, message),
    detail ? el("p", { class: "error-detail" }, detail) : null,
    hint ? el("p", { class: "error-hint" }, hint) : null,
    retry
      ? el(
          "div",
          { class: "error-actions" },
          el("button", { class: "btn btn-primary", type: "button", onClick: retry }, retryLabel),
        )
      : null,
  );
}

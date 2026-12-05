/* Mobile header: hide on scroll down, show on scroll up. */
const MOBILE = "(max-width: 639px)";

export function initHeader() {
  const header = document.querySelector("#app-header");
  if (!header) return;

  const media = typeof window.matchMedia === "function" ? window.matchMedia(MOBILE) : null;
  let lastY = window.scrollY || 0;
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY || 0;
    const mobile = media ? media.matches : false;

    if (!mobile || y < 80 || header.classList.contains("is-settings-open")) {
      header.classList.remove("is-hidden");
      lastY = y;
      return;
    }

    if (Math.abs(y - lastY) < 6) return;

    header.classList.toggle("is-hidden", y > lastY);
    lastY = y;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true },
  );

  if (media && typeof media.addEventListener === "function") {
    media.addEventListener("change", () => {
      if (!media.matches) header.classList.remove("is-hidden");
      lastY = window.scrollY || 0;
    });
  }
}

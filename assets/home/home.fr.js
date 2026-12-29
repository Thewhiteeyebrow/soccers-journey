(() => {
  window.sjHit?.("door");

  const header = document.querySelector(".masthead");
  const toggle = header.querySelector(".menu-switch");
  const compact = matchMedia("(max-width: 1020px)");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }

  function syncLayout() {
    toggle.hidden = !compact.matches;
    setMenu(false);
  }

  syncLayout();
  compact.addEventListener("change", syncLayout);
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("click", event => {
    if (!header.contains(event.target) || event.target.closest("a")) setMenu(false);
  });
  header.addEventListener("focusout", event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });

  // The anchor goes directly to the existing film page without dialog support.
  const watch = document.querySelector("#watch");
  const film = document.querySelector("#film");
  const video = film.querySelector("video");
  const error = document.querySelector("#film-error");
  if (!film.showModal || !video.canPlayType("video/mp4")) return;

  watch.setAttribute("aria-haspopup", "dialog");
  watch.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    film.showModal();
    if (video.error) {
      error.hidden = true;
      video.load();
    }
    video.play().catch(() => {
      // If autoplay is blocked, the native controls are still usable.
      if (video.error) error.hidden = false;
    });
  });

  video.addEventListener("error", () => { error.hidden = false; });
  video.addEventListener("contextmenu", event => event.preventDefault());
  video.addEventListener("play", () => window.sjHit?.("film_play"));
  video.addEventListener("timeupdate", () => {
    if (video.duration && video.currentTime >= video.duration - 5) window.sjHit?.("film_done");
  });
  film.addEventListener("click", event => {
    if (event.target === film) film.close();
  });
  film.addEventListener("close", () => {
    video.pause();
    watch.focus({ preventScroll: true });
  });
})();

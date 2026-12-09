/* RYMUSIX — lightweight navigation and YouTube Music search handoff. */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.querySelector("#music-search");
  const queryInput = document.querySelector("#music-query");
  const status = document.querySelector("#app-status");
  const pages = [...document.querySelectorAll(".page-view[data-page]")];
  const navButtons = [...document.querySelectorAll("[data-page-target]")];

  function setPage(pageName) {
    const page = pages.find((item) => item.dataset.page === pageName);
    if (!page) return;
    pages.forEach((item) => { item.hidden = item !== page; });
    navButtons.forEach((button) => {
      const active = button.dataset.pageTarget === pageName;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const heading = page.querySelector("h1");
    document.title = heading ? "RYMUSIX — " + heading.textContent.trim() : "RYMUSIX";
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior: motionPreference });
  }

  function searchMusic(rawQuery) {
    const query = String(rawQuery || "").trim();
    if (!query) {
      queryInput?.focus();
      if (status) status.textContent = "Enter a song, artist, or album to search.";
      return;
    }
    const url = window.RymusixMusicSource
      ? window.RymusixMusicSource.createSearchUrl(query)
      : "https://music.youtube.com/search?q=" + encodeURIComponent(query);
    window.open(url, "_blank", "noopener,noreferrer");
    if (status) status.textContent = "Opening YouTube Music search for " + query + ".";
  }

  navButtons.forEach((button) => {
    button.addEventListener("click", () => setPage(button.dataset.pageTarget));
  });
  searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    searchMusic(queryInput?.value);
  });
  document.querySelectorAll("[data-search-query]").forEach((button) => {
    button.addEventListener("click", () => {
      const query = button.dataset.searchQuery || "";
      if (queryInput) queryInput.value = query;
      searchMusic(query);
    });
  });
  queryInput?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") queryInput.value = "";
  });
  setPage("home");
});

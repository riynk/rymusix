/* RYMUSIX application entry point. */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.querySelector("#music-search");
  const queryInput = document.querySelector("#music-query");

  if (searchForm && queryInput && window.RymusixMusicSource) {
    searchForm.addEventListener("submit", (event) => {
      const query = queryInput.value.trim();
      if (!query) {
        event.preventDefault();
        queryInput.focus();
        return;
      }
      event.preventDefault();
      window.open(
        window.RymusixMusicSource.createSearchUrl(query),
        "_blank",
        "noopener,noreferrer"
      );
    });
  }

  if (window.RymusixAuth) window.RymusixAuth.initialize();
});

/* RYMUSIX application entry point. */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.querySelector("#music-search");
  const queryInput = document.querySelector("#music-query");

  if (!searchForm || !queryInput || !window.RymusixMusicSource) return;

  searchForm.addEventListener("submit", (event) => {
    const query = queryInput.value.trim();
    if (!query) {
      event.preventDefault();
      queryInput.focus();
      return;
    }

    // Open synchronously from the user's submit gesture. Keep native form
    // navigation as a fallback when the adapter script is unavailable.
    event.preventDefault();
    window.open(
      window.RymusixMusicSource.createSearchUrl(query),
      "_blank",
      "noopener,noreferrer"
    );
  });
});

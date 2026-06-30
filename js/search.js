/* Lightweight client-side search over loaded Markdown chapters. */
window.LDSFSearch = (() => {
  const MAX_RESULTS = 8;
  let index = [];

  function normalize(value) {
    return value.toLowerCase().replace(/\s+/g, " ").trim();
  }

  function stripMarkdown(markdown) {
    return markdown
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
      .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
      .replace(/[#>*_`|-]/g, " ");
  }

  function excerpt(text, query) {
    const source = stripMarkdown(text).replace(/\s+/g, " ").trim();
    const lower = source.toLowerCase();
    const start = Math.max(0, lower.indexOf(query.toLowerCase()) - 48);
    return source.slice(start, start + 150);
  }

  function renderResults(results, query) {
    const container = document.querySelector("#search-results");
    if (!query) {
      container.innerHTML = "";
      container.classList.remove("is-open");
      return;
    }

    if (!results.length) {
      container.innerHTML = '<p class="search__empty">검색 결과가 없습니다.</p>';
      container.classList.add("is-open");
      return;
    }

    container.innerHTML = results
      .map(
        (item) => `
          <a href="#${item.id}" class="search__item">
            <strong>${item.title}</strong>
            <span>${excerpt(item.markdown, query)}</span>
          </a>
        `,
      )
      .join("");
    container.classList.add("is-open");
  }

  function search(query) {
    const normalized = normalize(query);
    if (!normalized) return [];

    return index
      .map((item) => {
        const haystack = normalize(`${item.title} ${stripMarkdown(item.markdown)}`);
        const score = haystack.includes(normalized) ? haystack.indexOf(normalized) : -1;
        return { ...item, score };
      })
      .filter((item) => item.score >= 0)
      .sort((a, b) => a.score - b.score)
      .slice(0, MAX_RESULTS);
  }

  function init(chapters) {
    index = chapters;
    const input = document.querySelector("#search-input");
    const results = document.querySelector("#search-results");

    input.addEventListener("input", () => {
      renderResults(search(input.value), input.value.trim());
    });

    results.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        input.value = "";
        renderResults([], "");
        document.querySelector(".sidebar").classList.remove("is-open");
      }
    });
  }

  return { init };
})();

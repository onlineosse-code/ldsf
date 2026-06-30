/* Navigation owns scroll state, active chapter highlighting, and small layout controls. */
window.LDSFNavigation = (() => {
  const state = {
    headings: [],
    observer: null,
  };

  function slugify(text, fallback) {
    const slug = text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    return slug || fallback;
  }

  function uniqueId(base, used) {
    let id = base;
    let index = 2;
    while (used.has(id)) {
      id = `${base}-${index}`;
      index += 1;
    }
    used.add(id);
    return id;
  }

  function headingText(heading) {
    return [...heading.childNodes]
      .filter((node) => !node.classList?.contains("heading-anchor"))
      .map((node) => node.textContent)
      .join("")
      .trim();
  }

  function subcategoryHeadings(chapter) {
    const article = document.getElementById(chapter.id);
    if (!article) return [];

    return [...article.querySelectorAll("h2")]
      .filter((heading) => /^\d{2}\s+/.test(headingText(heading)))
      .map((heading) => ({
        id: heading.id,
        number: headingText(heading).match(/^(\d{2})\b/)?.[1] || "",
        title: headingText(heading).replace(/^\d{2}\s*/, ""),
      }));
  }

  function buildToc(chapters, options = {}) {
    const tocList = document.querySelector("#toc-list");
    tocList.innerHTML = chapters
      .map((chapter) => {
        const subcategories = options.nestedToc ? subcategoryHeadings(chapter) : [];
        if (!subcategories.length) {
          return `
          <li>
            <a href="#${chapter.id}" data-toc-link="${chapter.id}">
              <span>${chapter.number}</span>
              ${chapter.title}
            </a>
          </li>
        `;
        }

        return `
          <li class="toc-folder">
            <details open>
              <summary>
                <a href="#${chapter.id}" data-toc-link="${chapter.id}">
                  <span>${chapter.number}</span>
                  ${chapter.title}
                </a>
              </summary>
              <ol class="toc-sublist">
                ${subcategories
                  .map(
                    (subcategory) => `
                      <li>
                        <a href="#${subcategory.id}" data-toc-link="${subcategory.id}">
                          <span>${subcategory.number}</span>
                          ${subcategory.title}
                        </a>
                      </li>
                    `,
                  )
                  .join("")}
              </ol>
            </details>
          </li>
        `;
      })
      .join("");
  }

  function addHeadingPermalinks(root) {
    const used = new Set();
    root.querySelectorAll("h1, h2, h3, h4").forEach((heading, index) => {
      const base = heading.id || slugify(heading.textContent, `heading-${index + 1}`);
      heading.id = uniqueId(base, used);
      heading.classList.add("anchored-heading");

      const link = document.createElement("a");
      link.className = "heading-anchor";
      link.href = `#${heading.id}`;
      link.setAttribute("aria-label", `${heading.textContent.trim()}로 이동`);
      link.textContent = "#";
      heading.appendChild(link);
    });
  }

  function observeActiveHeadings(chapters, options = {}) {
    if (state.observer) state.observer.disconnect();
    const chapterHeadings = chapters.map((chapter) => document.getElementById(chapter.id)).filter(Boolean);
    const nestedHeadings = options.nestedToc
      ? chapters.flatMap((chapter) => subcategoryHeadings(chapter).map((subcategory) => document.getElementById(subcategory.id))).filter(Boolean)
      : [];
    state.headings = [...chapterHeadings, ...nestedHeadings];

    state.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;

        document.querySelectorAll("[data-toc-link]").forEach((link) => {
          link.classList.toggle("is-active", link.dataset.tocLink === visible.target.id);
        });
      },
      { rootMargin: "-18% 0px -72% 0px", threshold: 0.01 },
    );

    state.headings.forEach((heading) => state.observer.observe(heading));
  }

  function updateProgress() {
    const progress = document.querySelector("#reading-progress");
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    progress.style.transform = `scaleX(${Math.min(Math.max(ratio, 0), 1)})`;
  }

  function bindControls() {
    const sidebar = document.querySelector(".sidebar");
    const open = document.querySelector("[data-sidebar-open]");
    const close = document.querySelector("[data-sidebar-close]");
    const theme = document.querySelector("[data-theme-toggle]");
    const print = document.querySelector("[data-print]");
    const top = document.querySelector("[data-back-to-top]");
    const storedTheme = localStorage.getItem("ldsf-theme");

    if (storedTheme === "dark") document.documentElement.dataset.theme = "dark";
    theme.setAttribute("aria-pressed", document.documentElement.dataset.theme === "dark");

    open.addEventListener("click", () => sidebar.classList.add("is-open"));
    close.addEventListener("click", () => sidebar.classList.remove("is-open"));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") sidebar.classList.remove("is-open");
    });

    theme.addEventListener("click", () => {
      const isDark = document.documentElement.dataset.theme === "dark";
      document.documentElement.dataset.theme = isDark ? "" : "dark";
      localStorage.setItem("ldsf-theme", isDark ? "light" : "dark");
      theme.setAttribute("aria-pressed", String(!isDark));
      theme.textContent = isDark ? "Dark" : "Light";
    });

    print.addEventListener("click", () => window.print());
    top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    window.addEventListener("scroll", () => {
      updateProgress();
      top.classList.toggle("is-visible", window.scrollY > 640);
    }, { passive: true });
  }

  function init(chapters, root, options = {}) {
    addHeadingPermalinks(root);
    buildToc(chapters, options);
    observeActiveHeadings(chapters, options);
    updateProgress();
  }

  document.addEventListener("DOMContentLoaded", bindControls);

  return { init, slugify };
})();

/* App loads Markdown chapters, renders document HTML, and wires shared components. */
const DEFAULT_VERSION = "2.0";
const VERSION_PATHS = {
  "1.0": "content/v1/",
  "2.0": "content/v2/",
};
const FALLBACK_FILES = {
  "1.0": [
    "00-cover.md",
    "01-introduction.md",
    "02-brand-foundation.md",
    "03-brand-philosophy.md",
    "04-visual-language.md",
    "05-color-system.md",
    "06-typography.md",
    "07-ldsf-mark.md",
    "08-ldsf-frame.md",
    "09-ldsf-film.md",
    "10-photography.md",
    "11-copywriting.md",
    "12-tone-of-voice.md",
    "13-packaging.md",
    "14-detail-page.md",
    "15-web-experience.md",
    "16-social-media.md",
    "17-campaign.md",
    "18-product-philosophy.md",
    "19-ai-guideline.md",
    "20-brand-checklist.md",
    "21-future-vision.md",
  ],
  "2.0": [
    "01-origin.md",
    "02-identity.md",
    "03-movement.md",
    "04-experience.md",
    "05-community.md",
    "06-future.md",
  ],
};

function selectedVersion() {
  const pageVersion = document.body?.dataset.version;
  if (VERSION_PATHS[pageVersion]) return pageVersion;

  const scriptVersion = document.currentScript?.dataset.version;
  if (VERSION_PATHS[scriptVersion]) return scriptVersion;

  const requested = new URLSearchParams(window.location.search).get("version");
  return VERSION_PATHS[requested] ? requested : DEFAULT_VERSION;
}

const activeVersion = selectedVersion();
const CONTENT_PATH = VERSION_PATHS[activeVersion];

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseInline(value) {
  return escapeHtml(value)
    .replace(/!\[([^\]]*)]\(([^)]+)\)/g, '<figure><img src="$2" alt="$1"><figcaption>$1</figcaption></figure>')
    .replace(/\[([^\]]+)]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function renderTable(lines) {
  const rows = lines.map((line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
  const [head, , ...body] = rows;
  return `
    <div class="table-wrap">
      <table>
        <thead><tr>${head.map((cell) => `<th>${parseInline(cell)}</th>`).join("")}</tr></thead>
        <tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${parseInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  `;
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      html.push(`<pre><code class="language-${escapeHtml(language)}">${escapeHtml(code.join("\n"))}</code></pre>`);
      index += 1;
      continue;
    }

    if (/^\|.+\|$/.test(trimmed) && lines[index + 1] && /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(lines[index + 1].trim())) {
      const tableLines = [line, lines[index + 1]];
      index += 2;
      while (index < lines.length && /^\|.+\|$/.test(lines[index].trim())) {
        tableLines.push(lines[index]);
        index += 1;
      }
      html.push(renderTable(tableLines));
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${parseInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      html.push("<hr>");
      index += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quote = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quote.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      html.push(`<blockquote>${quote.map((item) => `<p>${parseInline(item)}</p>`).join("")}</blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(trimmed) || /^□\s*/.test(trimmed)) {
      const items = [];
      while (index < lines.length && (/^[-*]\s+/.test(lines[index].trim()) || /^□\s*/.test(lines[index].trim()))) {
        const item = lines[index].trim().replace(/^[-*]\s+/, "").replace(/^□\s*/, "");
        const checked = lines[index].trim().startsWith("□") ? '<span class="checkbox" aria-hidden="true"></span>' : "";
        items.push(`<li>${checked}${parseInline(item)}</li>`);
        index += 1;
      }
      html.push(`<ul class="${items.some((item) => item.includes("checkbox")) ? "checklist" : ""}">${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) {
        items.push(`<li>${parseInline(lines[index].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        index += 1;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paragraph = [trimmed];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(#{1,4})\s+/.test(lines[index].trim()) && !/^[-*]\s+/.test(lines[index].trim()) && !/^□\s*/.test(lines[index].trim()) && !/^---+$/.test(lines[index].trim())) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    html.push(`<p>${parseInline(paragraph.join(" "))}</p>`);
  }

  return html.join("\n");
}

function titleFromMarkdown(markdown, file) {
  const heading = markdown.match(/^#\s+(.+)$/m);
  return heading ? heading[1].replace(/<[^>]*>/g, "") : file.replace(/\.md$/, "");
}

function chapterNumber(title, index) {
  const match = title.match(/^(\d{2})\b/);
  return match ? match[1] : String(index + 1).padStart(2, "0");
}

async function loadManifest() {
  try {
    const response = await fetch(`${CONTENT_PATH}manifest.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error("Manifest not found");
    const manifest = await response.json();
    return manifest.files.map((item) => item.file);
  } catch (error) {
    const fallback = embeddedBundle();
    return fallback?.files?.map((item) => item.file) || FALLBACK_FILES[activeVersion];
  }
}

function embeddedBundle() {
  return window.LDSFContent?.versions?.[activeVersion] || (window.LDSFContent?.version === activeVersion ? window.LDSFContent : null);
}

function embeddedChapter(file) {
  return embeddedBundle()?.chapters?.find((chapter) => chapter.file === file);
}

async function loadChapters() {
  const files = await loadManifest();
  const chapters = await Promise.all(
    files.map(async (file, index) => {
      let markdown = "";
      try {
        const response = await fetch(`${CONTENT_PATH}${file}`, { cache: "no-cache" });
        if (!response.ok) throw new Error(`${file} fetch failed`);
        markdown = await response.text();
      } catch (error) {
        const fallback = embeddedChapter(file);
        if (!fallback) throw new Error(`${file} 파일을 불러오지 못했습니다.`);
        markdown = fallback.markdown;
      }
      const title = titleFromMarkdown(markdown, file);
      return {
        id: `chapter-${chapterNumber(title, index)}`,
        number: chapterNumber(title, index),
        title: title.replace(/^\d{2}\s*/, ""),
        file,
        markdown,
      };
    }),
  );
  return chapters;
}

function renderDocument(chapters) {
  const root = document.querySelector("#document-root");
  root.innerHTML = chapters
    .map(
      (chapter) => `
        <article class="chapter" id="${chapter.id}" data-file="${chapter.file}">
          ${markdownToHtml(chapter.markdown)}
        </article>
      `,
    )
    .join("");
}

function updateVersionLabels(bundle) {
  const title = bundle?.title || (activeVersion === "1.0" ? "LDSF Design System 1.0" : "LDSF OS 2.0");
  document.title = `${title} | Brand Operating System`;
  document.querySelector("[data-document-title]").textContent = title;
  document.querySelector("[data-version-label]").textContent = activeVersion === "1.0" ? "Design System 1.0" : "OS 2.0";
  document.querySelector("#site-title").textContent = title;
}

async function init() {
  const root = document.querySelector("#document-root");
  try {
    updateVersionLabels(embeddedBundle());
    const chapters = await loadChapters();
    renderDocument(chapters);
    window.LDSFNavigation.init(chapters, root, {
      nestedToc: document.body.dataset.tocStyle === "folder",
    });
    window.LDSFSearch.init(chapters);
  } catch (error) {
    root.innerHTML = `<div class="callout callout--error"><strong>문서를 불러오지 못했습니다.</strong><p>${escapeHtml(error.message)}</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", init);

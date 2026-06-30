/* Builds LDSF 1.0 source chapters and LDSF OS 2.0 grouped chapters from the original text. */
const fs = require("fs");
const path = require("path");

const rootDir = path.join(__dirname, "..");
const sourcePath = path.join(rootDir, "LDSF Design System 1.0.txt");
const contentDir = path.join(rootDir, "content");
const v1Dir = path.join(contentDir, "v1");
const v2Dir = path.join(contentDir, "v2");

const v1Files = [
  ["00", "Cover", "00-cover.md"],
  ["01", "Introduction", "01-introduction.md"],
  ["02", "Brand Foundation", "02-brand-foundation.md"],
  ["03", "Brand Philosophy", "03-brand-philosophy.md"],
  ["04", "Visual Language", "04-visual-language.md"],
  ["05", "Color System", "05-color-system.md"],
  ["06", "Typography", "06-typography.md"],
  ["07", "LDSF MARK", "07-ldsf-mark.md"],
  ["08", "LDSF FRAME", "08-ldsf-frame.md"],
  ["09", "LDSF FILM", "09-ldsf-film.md"],
  ["10", "Photography", "10-photography.md"],
  ["11", "Copywriting", "11-copywriting.md"],
  ["12", "Tone of Voice", "12-tone-of-voice.md"],
  ["13", "Packaging", "13-packaging.md"],
  ["14", "Detail Page", "14-detail-page.md"],
  ["15", "Web Experience", "15-web-experience.md"],
  ["16", "Social Media", "16-social-media.md"],
  ["17", "Campaign", "17-campaign.md"],
  ["18", "Product Philosophy", "18-product-philosophy.md"],
  ["19", "AI Creative Guideline", "19-ai-guideline.md"],
  ["20", "Brand Checklist", "20-brand-checklist.md"],
  ["21", "Future Vision", "21-future-vision.md"],
];

const v2Groups = [
  {
    file: "01-origin.md",
    title: "01 ORIGIN",
    subtitle: "왜 존재하는가",
    intro:
      "LDSF의 시작점은 운동이 끝난 이후의 경험이다. 세탁을 생활의 뒷정리가 아니라 다음 움직임을 준비하는 회복의 루틴으로 해석한다.",
    chapters: ["01", "02"],
  },
  {
    file: "02-identity.md",
    title: "02 IDENTITY",
    subtitle: "우리는 누구인가",
    intro:
      "LDSF는 스포츠 세탁 브랜드를 넘어 움직이는 사람들의 회복과 자신감을 설계하는 Sports Refresh Brand다.",
    chapters: ["03", "18"],
  },
  {
    file: "03-movement.md",
    title: "03 MOVEMENT",
    subtitle: "우리는 어떻게 표현하는가",
    intro:
      "LDSF의 표현 체계는 움직임을 기준으로 정리한다. MARK, FRAME, FILM, COPY를 중심으로 시각, 이미지, 영상, 언어가 하나의 브랜드 리듬을 만든다.",
    chapters: ["04", "05", "06", "07", "08", "09", "10", "11", "12", "19"],
  },
  {
    file: "04-experience.md",
    title: "04 EXPERIENCE",
    subtitle: "사람들은 어떻게 브랜드를 경험하는가",
    intro:
      "브랜드는 제품, 패키지, 상세페이지, 웹사이트, 체크리스트처럼 사람들이 만나는 접점에서 완성된다. 모든 접점은 다음 움직임을 준비하게 만드는 경험으로 이어져야 한다.",
    chapters: ["13", "14", "15", "20"],
  },
  {
    file: "05-community.md",
    title: "05 COMMUNITY",
    subtitle: "우리는 누구와 함께 움직이는가",
    intro:
      "LDSF는 고객보다 커뮤니티를 먼저 본다. 움직이는 사람들의 기록, 문화, 캠페인을 통해 브랜드가 함께 움직이는 방식을 만든다.",
    chapters: ["16", "17"],
  },
  {
    file: "06-future.md",
    title: "06 FUTURE",
    subtitle: "우리는 어디로 가는가",
    intro:
      "LDSF의 미래는 제품 수를 늘리는 것이 아니라 움직이는 사람들의 삶 속에 자연스럽게 들어가는 브랜드가 되는 것이다.",
    chapters: ["21"],
  },
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function cleanDir(dir) {
  ensureDir(dir);
  fs.readdirSync(dir)
    .filter((name) => name.endsWith(".md") || name === "manifest.json")
    .forEach((name) => fs.rmSync(path.join(dir, name), { force: true }));
}

function parseSource(text) {
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n");
  const chapters = new Map();
  let current = null;

  lines.forEach((line) => {
    const match = line.match(/^#?\s*(\d{2})\s+(.+?)\s*$/);
    if (match && v1Files.some(([number, title]) => number === match[1] && title === match[2])) {
      if (!chapters.has(match[1])) {
        current = {
          number: match[1],
          title: match[2],
          lines: [],
        };
        chapters.set(match[1], current);
      } else {
        current = null;
      }
      return;
    }

    if (current) current.lines.push(line);
  });

  return chapters;
}

function markdownTitle(number, title) {
  return `${number} ${title}`;
}

function chapterMarkdown(chapter) {
  if (!chapter) return "";
  const body = chapter.lines.join("\n").trim();
  return `# ${markdownTitle(chapter.number, chapter.title)}\n\n${body}\n`;
}

function demoteHeadings(markdown) {
  return markdown
    .split("\n")
    .map((line) => (line.startsWith("#") ? `#${line}` : line))
    .join("\n")
    .trim();
}

function groupedMarkdown(group, chapters) {
  const sections = group.chapters.map((number) => {
    const chapter = chapters.get(number);
    if (!chapter) {
      const fallback = v1Files.find(([itemNumber]) => itemNumber === number);
      return `## ${fallback ? markdownTitle(fallback[0], fallback[1]) : number}\n\n> 원본 1.0 문서에 해당 챕터 본문이 없습니다.`;
    }

    return demoteHeadings(chapterMarkdown(chapter));
  });

  return [
    `# ${group.title}`,
    "",
    `## ${group.subtitle}`,
    "",
    group.intro,
    "",
    "## 1.0 소분류",
    "",
    ...sections,
    "",
  ].join("\n");
}

function writeManifest(dir, title, files) {
  fs.writeFileSync(
    path.join(dir, "manifest.json"),
    `${JSON.stringify(
      {
        title,
        version: title.includes("2.0") ? "2.0" : "1.0",
        files,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
}

const source = fs.readFileSync(sourcePath, "utf8");
const chapters = parseSource(source);

cleanDir(v1Dir);
cleanDir(v2Dir);

const v1ManifestFiles = v1Files.map(([number, title, file]) => {
  const chapter = chapters.get(number);
  const markdown =
    chapterMarkdown(chapter) ||
    `# ${markdownTitle(number, title)}\n\n> 원본 \`LDSF Design System 1.0.txt\`에는 해당 챕터 본문이 포함되어 있지 않습니다.\n`;
  fs.writeFileSync(path.join(v1Dir, file), markdown, "utf8");
  return { file, title: markdownTitle(number, title) };
});

writeManifest(v1Dir, "LDSF Design System 1.0", v1ManifestFiles);

const v2ManifestFiles = v2Groups.map((group) => {
  fs.writeFileSync(path.join(v2Dir, group.file), groupedMarkdown(group, chapters), "utf8");
  return { file: group.file, title: group.title };
});

writeManifest(v2Dir, "LDSF OS 2.0", v2ManifestFiles);

cleanDir(contentDir);
v2ManifestFiles.forEach(({ file }) => {
  fs.copyFileSync(path.join(v2Dir, file), path.join(contentDir, file));
});
fs.copyFileSync(path.join(v2Dir, "manifest.json"), path.join(contentDir, "manifest.json"));

console.log(`Built ${v1ManifestFiles.length} LDSF 1.0 chapters in ${path.relative(rootDir, v1Dir)}.`);
console.log(`Built ${v2ManifestFiles.length} LDSF OS 2.0 chapters in ${path.relative(rootDir, v2Dir)} and content/.`);

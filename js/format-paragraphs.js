/* Groups overly short LDSF 2.0 Markdown prose blocks into readable paragraphs. */
const fs = require("fs");
const path = require("path");

const rootDir = path.join(__dirname, "..");
const targets = [path.join(rootDir, "content"), path.join(rootDir, "content", "v2")];

function isHeading(block) {
  return /^#{1,6}\s/.test(block);
}

function isSpecial(block) {
  return (
    isHeading(block) ||
    /^---+$/.test(block) ||
    /^```/.test(block) ||
    /^>/.test(block) ||
    /^[-*]\s+/.test(block) ||
    /^\d+\.\s+/.test(block) ||
    /^□\s*/.test(block) ||
    /^\|/.test(block) ||
    /^!\[/.test(block)
  );
}

function isLabel(block) {
  return (
    (/^[A-Z][A-Za-z0-9 &'.-]{2,42}$/.test(block) && !/[.!?]$/.test(block)) ||
    /^\d+(?:\.\d+)?\s+[A-Z][A-Za-z0-9 &'.-]{2,42}$/.test(block)
  );
}

function splitBlocks(markdown) {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/([^\n])\n(#{1,6}\s)/g, "$1\n\n$2")
    .replace(/^(\d+(?:\.\d+)+\s+[^\n]+)\n(?=\S)/gm, "$1\n\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function shouldFlush(current, next) {
  const text = current.join(" ");
  const combined = `${text} ${next}`;

  if (!current.length) return false;
  if (/[,，]$/.test(text.trim())) return false;
  if (combined.length > 330 && text.length > 150) return true;
  if (current.length >= 4 && text.length > 180) return true;
  return false;
}

function flushParagraph(output, current) {
  if (!current.length) return;
  output.push(current.join(" "));
  current.length = 0;
}

function formatMarkdown(markdown) {
  const blocks = splitBlocks(markdown);
  const output = [];
  const current = [];

  blocks.forEach((block) => {
    if (isSpecial(block) || isLabel(block)) {
      flushParagraph(output, current);
      output.push(block);
      return;
    }

    block
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?。])\s+/)
      .filter(Boolean)
      .forEach((sentence) => {
        if (shouldFlush(current, sentence)) {
          flushParagraph(output, current);
        }
        current.push(sentence);
      });
  });

  flushParagraph(output, current);
  return `${output.join("\n\n")}\n`;
}

targets.forEach((contentDir) => {
  const manifestPath = path.join(contentDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) return;

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.files.forEach(({ file }) => {
    const filePath = path.join(contentDir, file);
    const original = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    fs.writeFileSync(filePath, formatMarkdown(original), "utf8");
    console.log(`Formatted ${path.relative(rootDir, filePath)}`);
  });
});

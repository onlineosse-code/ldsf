/* Groups overly short Markdown prose blocks into more readable paragraphs. */
const fs = require("fs");
const path = require("path");

const contentDir = path.join(__dirname, "..", "content");
const manifest = JSON.parse(fs.readFileSync(path.join(contentDir, "manifest.json"), "utf8"));
const skipFiles = new Set();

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
    /^□\s*/.test(block) ||
    /^\|/.test(block) ||
    /^!\[/.test(block)
  );
}

function isLabel(block) {
  return /^[A-Z][A-Za-z0-9 &'.-]{2,42}$/.test(block) && !/[.!?]$/.test(block);
}

function splitBlocks(markdown) {
  return markdown
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function shouldFlush(current, next) {
  const text = current.join(" ");
  const combined = `${text} ${next}`;

  if (!current.length) return false;
  if (/[,，]$/.test(text.trim())) return false;
  if (combined.length > 245 && text.length > 115) return true;
  if (current.length >= 3 && text.length > 130) return true;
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

manifest.files.forEach(({ file }) => {
  if (skipFiles.has(file)) return;
  const filePath = path.join(contentDir, file);
  const original = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  fs.writeFileSync(filePath, formatMarkdown(original), "utf8");
  console.log(`Formatted ${file}`);
});

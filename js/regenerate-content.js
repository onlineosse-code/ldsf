/* Regenerates js/content.generated.js from content/*.md for offline file:// viewing. */
const fs = require("fs");
const path = require("path");

const outputPath = path.join(__dirname, "content.generated.js");

function readBundle(relativeDir) {
  const dir = path.join(__dirname, "..", relativeDir);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
  const chapters = manifest.files.map((item) => ({
    file: item.file,
    title: item.title,
    markdown: fs.readFileSync(path.join(dir, item.file), "utf8").replace(/^\uFEFF/, ""),
  }));

  return {
    title: manifest.title,
    version: manifest.version,
    files: manifest.files,
    chapters,
  };
}

const rootBundle = readBundle("content");
const versions = {
  "1.0": readBundle(path.join("content", "v1")),
  "2.0": readBundle(path.join("content", "v2")),
};

const output = `/* Generated fallback content for file:// viewing. Edit content/*.md, then regenerate this file for offline use. */
window.LDSFContent = ${JSON.stringify(
  {
    ...rootBundle,
    versions,
  },
  null,
  2,
)};
`;

fs.writeFileSync(outputPath, output, "utf8");
console.log(`Generated ${path.relative(process.cwd(), outputPath)} with ${rootBundle.chapters.length} chapters.`);

import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, relative, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = join(__dirname, "..", "src");

function getAllFiles(dir, exts = [".ts", ".tsx"]) {
  let files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files = files.concat(getAllFiles(full, exts));
    } else if (exts.some(e => full.endsWith(e))) {
      files.push(full);
    }
  }
  return files;
}

function toRelative(fromFile, toAlias) {
  // toAlias e.g. "@/lib/utils" -> srcDir + "/lib/utils"
  const target = join(srcDir, toAlias.replace(/^@\//, ""));
  const fromDir = dirname(fromFile);
  let rel = relative(fromDir, target).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = "./" + rel;
  return rel;
}

const files = getAllFiles(srcDir);
let totalReplaced = 0;

for (const file of files) {
  let content = readFileSync(file, "utf-8");
  const original = content;
  
  // Replace all "@/..." imports
  content = content.replace(/(from\s+['"])(@\/[^'"]+)(['"])/g, (match, p1, p2, p3) => {
    const rel = toRelative(file, p2);
    return `${p1}${rel}${p3}`;
  });
  
  if (content !== original) {
    writeFileSync(file, content, "utf-8");
    const relFile = relative(srcDir, file).replace(/\\/g, "/");
    console.log(`✓ Fixed: ${relFile}`);
    totalReplaced++;
  }
}

console.log(`\nDone! ${totalReplaced} files updated.`);

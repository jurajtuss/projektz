import { execFileSync } from "node:child_process";

// This release changed the public headings, previews and indexing metadata on every page.
// Keep this floor fixed across rebuilds. Use lastModified for edits in exports without Git.
const metadataRelease = "2026-12-08";
let dates;
function sourceDates() {
  const result = new Map();
  try {
    const history = execFileSync("git", ["-c", "core.quotepath=false", "log", "--format=@%ct", "--name-only", "--", "src/obsah"], {encoding:"utf8", stdio:["ignore","pipe","ignore"]});
    let day;
    for (const line of history.split("\n")) {
      if (line.startsWith("@")) day = new Date(Number(line.slice(1)) * 1000).toISOString().slice(0,10);
      else if (line && !result.has(line)) result.set(line, day);
    }
  } catch { /* A source archive may be built outside a Git checkout. */ }
  return result;
}
export function lastmod(item) {
  dates ??= sourceDates();
  return [metadataRelease, item.data.dateISO?.slice(0,10), item.data.lastModified,
    dates.get(item.inputPath.replace(/^\.\//,""))].filter(Boolean).sort().at(-1);
}

// The command line of the tools that write files derived from other files of the repository:
// writes them, or with --check writes nothing and exits 1 if one is out of date.
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"

/**
 * Writes or checks a tool's files, when that tool is the program being run and not imported.
 *
 * @param {string} url The tool's import.meta.url.
 * @param {() => Object<string, string>} generated The files, by path from the repository root,
 *     with their expected text.
 */
export function writeOrCheck(url, generated) {
  if (!process.argv[1] || url !== pathToFileURL(process.argv[1]).href) return
  const check = process.argv.includes("--check")
  const root = new URL("../", import.meta.url)
  let stale = 0
  for (const [path, text] of Object.entries(generated())) {
    const file = fileURLToPath(new URL(path, root))
    let current = ""
    try { current = readFileSync(file, "utf8") } catch { /* missing counts as out of date */ }
    if (check) {
      if (current !== text) { console.error(path + " is out of date: run " + fileURLToPath(url).slice(fileURLToPath(root).length)); stale++ }
    } else {
      writeFileSync(file, text)
      console.log("wrote " + path)
    }
  }
  // Not process.exit(): it would drop the lines that a full pipe has not taken yet.
  process.exitCode = stale ? 1 : 0
}

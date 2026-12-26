// Loads Logic.js the way QML does (minus its `.pragma library` line), once, for the tools and the
// tests: `import { L } from "./logic.mjs"`. Also reads a file at a git revision (checkRevision,
// showAt), and Logic.js as it was there (logicAt), for comparing old and new behavior.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import vm from "node:vm"

/** The repository this tool belongs to, where git runs. */
const ROOT = fileURLToPath(new URL("../", import.meta.url))

/**
 * Runs Logic.js's source in a fresh context.
 *
 * @param {string} text The source of Logic.js.
 * @returns {Object<string, *>} Its globals: its functions and constants.
 */
function load(text) {
  const context = {}
  vm.runInNewContext(text.replace(".pragma library", ""), context)
  return context
}

/** Logic.js's globals: its functions and constants. */
export const L = load(readFileSync(new URL("../Logic.js", import.meta.url), "utf8"))

/**
 * Why a revision is refused before it reaches git: one that is empty, could be read as an option,
 * could move the path (`:`), or holds characters outside printable ASCII.
 *
 * @param {string} rev The revision.
 * @returns {string} The reason, or "" when it may be used.
 */
export function checkRevision(rev) {
  if (!rev || rev.startsWith("-") || rev.includes(":") || /[^\x20-\x7e]/.test(rev)) {
    return "it must not be empty, start with -, contain : or hold characters outside printable ASCII"
  }
  return ""
}

/**
 * A file's text at a git revision: `git show <rev>:<path>`, run without a shell from this
 * repository, whatever GIT_ variables a hook exports.
 *
 * @param {string} rev The revision, checked by checkRevision.
 * @param {string} path The file's path from the repository root.
 * @returns {string} Its text.
 * @throws {Error} For a refused revision (before git runs), or when git fails (with git's
 *     stdout and stderr).
 */
export function showAt(rev, path) {
  const why = checkRevision(rev)
  if (why) throw new Error(`revision ${JSON.stringify(rev)} refused: ${why}`)
  // Without the GIT_ variables a git hook exports (GIT_DIR, GIT_WORK_TREE...), git finds the
  // repository from ROOT, the one this tool belongs to.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))
  try {
    // 64 MiB: a theme may hold far more than Node's 1 MiB default.
    return execFileSync("git", ["show", `${rev}:${path}`], { cwd: ROOT, env: env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 })
  } catch (e) {
    const err = /** @type {*} */ (e)
    const out = (String(err.stdout || "") + String(err.stderr || "")).trim() || String(err.message)
    throw new Error(`git show ${rev}:${path} failed: ${out}`)
  }
}

/**
 * Logic.js as it was at a git revision, loaded the same way as L, in a fresh context.
 * The logic-split change will split Logic.js into several files: this function then has to load
 * what the revision holds.
 *
 * @param {string} rev The revision, checked by checkRevision.
 * @returns {Object<string, *>} Its globals: its functions and constants.
 * @throws {Error} As showAt.
 */
export function logicAt(rev) {
  return load(showAt(rev, "Logic.js"))
}

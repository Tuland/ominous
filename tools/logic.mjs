// The plugin's logic for the tools and the tests: `import { L } from "./logic.mjs"` gives the
// modules of logic/ as QML loads them (logic/index.mjs), and `V` those of view/, the texts. Also reads a file at a git revision
// (checkRevision, showAt), and the logic as it was there (logicAt), for comparing old and new
// behavior: the modules of logic/, or Logic.js at a revision before they existed.
import { execFileSync } from "node:child_process"
import { posix } from "node:path"
import { fileURLToPath } from "node:url"
import vm from "node:vm"

/** The repository this tool belongs to, where git runs. */
const ROOT = fileURLToPath(new URL("../", import.meta.url))

/** The plugin's logic: every function and value that logic/index.mjs exports. */
export * as L from "../logic/index.mjs"
/** What the card, the panel and the terminal say: everything that view/index.mjs exports. */
export * as V from "../view/index.mjs"

/**
 * Runs a script of the logic in a fresh context: the modules joined by modulesText, or Logic.js
 * (whose `.pragma library` line is not JavaScript).
 *
 * @param {string} text The script.
 * @returns {Object<string, *>} Its globals: its functions and constants.
 */
function load(text) {
  const context = {}
  vm.runInNewContext(text.replace(".pragma library", ""), context)
  return context
}

/**
 * The modules of logic/ as one script, in the order ES modules run them: from logic/index.mjs,
 * each module after the modules it imports, depth first; a module already seen is skipped, so a
 * cycle ends. Each module loses its `import` lines and the `export ` keyword of its
 * declarations. The top-level names of the modules are unique (tests/style.test.mjs), so the
 * script declares the same names the modules export.
 *
 * @param {(path: string) => string} read Reads a file by its path from the repository root.
 * @returns {string} The script.
 */
function modulesText(read) {
  const seen = new Set()
  const parts = []
  const visit = (/** @type {string} */ path) => {
    if (seen.has(path)) return
    seen.add(path)
    const text = read(path)
    for (const m of text.matchAll(/^(?:import|export) .* from "(\.\.?\/[\w\/-]+\.mjs)"$/gm)) visit(posix.join(posix.dirname(path), m[1]))
    if (path !== "logic/index.mjs") parts.push(text.replace(/^import .*$/gm, "").replace(/^export (?=var |function )/gm, ""))
  }
  visit("logic/index.mjs")
  return parts.join("\n")
}

/**
 * The logic loaded in a fresh context from the modules that a reader gives (modulesText): the
 * way logicAt reads a revision, which a test also runs on the working tree.
 *
 * @param {(path: string) => string} read Reads a file by its path from the repository root.
 * @returns {Object<string, *>} Its globals: its functions and constants.
 */
export function logicFrom(read) {
  return load(modulesText(read))
}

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
  // repository from ROOT, the one this tool belongs to. LC_ALL=C keeps git's messages in English,
  // which logicAt reads.
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))), LC_ALL: "C" }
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
 * The logic as it was at a git revision, in a fresh context: the modules of logic/ there
 * (logicFrom), or, at a revision before the logic-split change, Logic.js.
 *
 * @param {string} rev The revision, checked by checkRevision.
 * @returns {Object<string, *>} Its globals: its functions and constants.
 * @throws {Error} As showAt; a revision with neither layout throws git's reason for Logic.js.
 */
export function logicAt(rev) {
  try {
    return logicFrom((path) => showAt(rev, path))
  } catch (e) {
    // Git's two ways of saying the revision has no logic/index.mjs: it is not in the working tree
    // either, or it is.
    if (!/path 'logic\/index\.mjs' (does not exist in|exists on disk, but not in) '/.test(String(/** @type {*} */ (e).message))) throw e
    return load(showAt(rev, "Logic.js"))
  }
}

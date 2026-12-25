// Loads Logic.js the way QML does (minus its `.pragma library` line), once, for the tools and the
// tests: `import { L } from "./logic.mjs"`.
import { readFileSync } from "node:fs"
import vm from "node:vm"

/** Logic.js's globals: its functions and constants. */
export const L = {}
vm.runInNewContext(readFileSync(new URL("../Logic.js", import.meta.url), "utf8").replace(".pragma library", ""), L)

#!/usr/bin/env node
// Writes the two files derived from the config declaration in logic/config.mjs:
//   docs/ominous.example.jsonc   the printed config with every default, to copy as a start
//   docs/ominous.schema.json     the JSON Schema editors use for ominous.json
//   tools/make-config-docs.mjs          write both
//   tools/make-config-docs.mjs --check  write nothing; exit 1 if a file differs from the code
// Both come from the defaults only, never from anyone's own ominous.json.
// tests/docs.test.mjs fails when they are out of date.
import { writeOrCheck } from "./generated.mjs"
import { L } from "./logic.mjs"

/** The files this script owns, by path from the repository root, with their expected text. */
export const generated = () => ({
  "docs/ominous.example.jsonc": L.formatConfig(L.normalizeConfig(null), [], []),
  "docs/ominous.schema.json": JSON.stringify(L.configSchema(), null, 2) + "\n",
})

writeOrCheck(import.meta.url, generated)

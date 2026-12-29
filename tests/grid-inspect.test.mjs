// tools/grid-inspect.mjs: its commands as pure functions, then the script itself in a subprocess
// (arguments, exit codes, git, the stale check in a temporary copy of the repository).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { execFileSync, spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { after, describe, test } from "node:test"
import { deflateSync, crc32 } from "node:zlib"
import { InspectError, decodePng, diff, diffSince, find, loadTheme, mirror, palette, phases, photo, readPng, safe, show } from "../tools/grid-inspect.mjs"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const TOOL = ROOT + "tools/grid-inspect.mjs"
const rawOf = (name) => JSON.parse(readFileSync(ROOT + "themes/" + name + ".json", "utf8"))
const marine = loadTheme(rawOf("marine"))
const scratch = mkdtempSync(join(tmpdir(), "grid-inspect-"))
after(() => rmSync(scratch, { recursive: true, force: true }))

/**
 * Runs the tool as a script.
 *
 * @param {string[]} args Its arguments.
 * @param {string} [tool] The script, by default the checkout's.
 * @param {string} [cwd] The working directory.
 * @returns {{status: ?number, stdout: string, stderr: string}}
 */
const run = (args, tool = TOOL, cwd = ROOT, env = process.env) => spawnSync(process.execPath, [tool, ...args], { cwd, env, encoding: "utf8" })
// The environment without the GIT_ variables a git hook exports (the pre-push hook runs these
// tests): with GIT_DIR set, a git command in the temporary copy would write to the checkout.
const noGit = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))

/**
 * Asserts that a call throws an InspectError with this status and a message matching re.
 *
 * @param {Function} fn The call.
 * @param {number} status The exit status.
 * @param {RegExp} re The message.
 */
const throwsWith = (fn, status, re) => assert.throws(fn, (e) => e instanceof InspectError && e.status === status && re.test(e.message))

/**
 * A small theme, 3x2, with the given palette and phase frames.
 *
 * @param {Object<string, string>} pal The palette.
 * @param {Object<string, string[][]>} frames Frames per phase.
 * @returns {*}
 */
const tiny = (pal, frames) => ({ palette: pal, phases: Object.fromEntries(Object.entries(frames).map(([p, f]) => [p, { frames: f }])) })

describe("grid-inspect: show", () => {
  test("a full frame: 40 numbered rows of exactly 40 letters", () => {
    const lines = show(marine, "relaxed", "0").split("\n")
    const rows = lines.slice(3)
    assert.equal(rows.length, 40)
    rows.forEach((l, r) => {
      assert.equal(l.slice(0, 5), String(r).padStart(3, " ") + "  ")
      assert.equal(l.slice(5), marine.phases.relaxed.frames[0][r])
      assert.equal(l.slice(5).length, 40)
    })
  })

  test("a crop, with its column numbers", () => {
    const lines = show(marine, "tense", "3", "28-30", "10-12").split("\n")
    assert.match(lines[0], /rows 28-30, cols 10-12/)
    assert.equal(lines[1].trim() + lines[2].trim(), "111012")
    assert.deepEqual(lines.slice(3).map((l) => l.slice(5)), [28, 29, 30].map((r) => marine.phases.tense.frames[3][r].slice(10, 13)))
  })

  test("bad numbers and phases are usage errors naming the valid range", () => {
    throwsWith(() => show(marine, "sleepy", "0"), 2, /unknown phase sleepy/)
    throwsWith(() => show(marine, "tense", "12"), 2, /from 0 to 11, not 12/)
    throwsWith(() => show(marine, "tense", "1.5"), 2, /whole number/)
    throwsWith(() => show(marine, "tense", "0", "30-20"), 2, /starts after it ends/)
    throwsWith(() => show(marine, "tense", "0", "0-40"), 2, /from 0 to 39/)
    throwsWith(() => show(marine, "tense", "0", null, "x"), 2, /range A-B/)
  })

  test("a phase with no frames in an otherwise valid sprite", () => {
    const t = loadTheme(tiny({ a: "#000000" }, { relaxed: [["aa"]] }))
    throwsWith(() => show(t, "angry", "0"), 2, /no frames in angry/)
  })
})

describe("grid-inspect: show --mean and phases", () => {
  test("--mean: the luma of the cells with a #rrggbb value, by hand; transparent and roles left out", () => {
    // Gray a (L 30) and b (L 90), c transparent, d a role. Rows 0-1, cols 1-2 are b c / a b:
    // (90 + 30 + 90) / 3 = 70 over 3 of 4 cells.
    const t = loadTheme(tiny({ a: "#1e1e1e", b: "#5a5a5a", c: "transparent", d: "accent" }, { relaxed: [["abc", "dab"]], tense: [["abc", "dab"]], angry: [["abc", "dab"]] }))
    const last = (out) => out.split("\n").at(-1)
    assert.equal(last(show(t, "relaxed", "0", "0-1", "1-2", true)), "mean L 70 over 3 of 4 cells (the rest transparent or a role)")
    assert.equal(last(show(t, "relaxed", "0", "0-0", "2-2", true)), "mean L none: no cell of the 1 has a #rrggbb value")
    // A range of the marine, computed here from its palette.
    const raw = rawOf("marine"), rows = marine.phases.tense.frames[3].slice(28, 32).map((r) => r.slice(12, 25))
    const ls = rows.join("").split("").map((l) => raw.palette[l]).filter((v) => /^#[0-9a-f]{6}$/i.test(v))
      .map((v) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))).map(([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b)
    assert.match(last(show(marine, "tense", "3", "28-31", "12-24", true)), new RegExp(`^mean L ${Math.round(ls.reduce((a, b) => a + b, 0) / ls.length)} over ${ls.length} of 52 cells`))
    assert.equal(show(marine, "tense", "3", "28-31", "12-24"), show(marine, "tense", "3", "28-31", "12-24", true).split("\n").slice(0, -1).join("\n"))
  })

  test("phases: the marine's frame counts, loopFrom and frameMs are its theme file's", () => {
    const raw = rawOf("marine"), lines = phases(marine).split("\n")
    assert.equal(lines.length, 3)
    for (const [i, p] of ["relaxed", "tense", "angry"].entries()) {
      const spec = raw.phases[p], loopFrom = spec.loopFrom ?? 0
      assert.match(lines[i], new RegExp(`^${p}: ${spec.frames.length} frames, 40x40, loopFrom ${loopFrom}, frameMs ${marine.phases[p].frameMs},`))
      if (spec.frameMs !== undefined) assert.equal(marine.phases[p].frameMs, spec.frameMs)
    }
    assert.match(lines[1], /intro 7\.2 s, loop 3\.6 s$/)
  })

  test("the script: --mean takes no value, phases takes one theme", () => {
    assert.match(run(["show", "marine", "relaxed", "0", "--rows", "0-1", "--mean"]).stdout, /^mean L /m)
    assert.equal(run(["phases", "marine"]).stdout, phases(marine) + "\n")
    assert.equal(run(["phases"]).status, 2)
  })
})

describe("grid-inspect: diff", () => {
  test("a frame against itself: 0 cells", () => {
    assert.match(diff(marine, "angry", "5", "5"), /^angry: frame 5 -> frame 5\n0 cells differ$/)
  })

  test("two different frames: each changed cell with its letters and values", () => {
    const [x, y] = [marine.phases.angry.frames[0], marine.phases.angry.frames[20]]
    const expected = []
    for (let r = 0; r < 40; r++) for (let c = 0; c < 40; c++) if (x[r][c] !== y[r][c]) expected.push([r, c])
    assert.ok(expected.length > 0)
    const lines = diff(marine, "angry", "0", "20").split("\n")
    assert.equal(lines[1], `${expected.length} cells differ`)
    const [r, c] = expected[0]
    assert.equal(lines[2], `${r},${c}: ${x[r][c]} (${marine.palette[x[r][c]]}) -> ${y[r][c]} (${marine.palette[y[r][c]]})`)
  })

  test("bands: one change in each, one in neither, last", () => {
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["aaa", "aaa", "aaa"], ["baa", "aba", "aab"]] }))
    assert.equal(diff(t, "relaxed", "0", "1", "0-0,2-2"),
      "relaxed: frame 0 -> frame 1\n3 cells differ\nrows 0-0: 1\n0,0: a (#000000) -> b (#ffffff)\n" +
      "rows 2-2: 1\n2,2: a (#000000) -> b (#ffffff)\nin no band: 1\n1,1: a (#000000) -> b (#ffffff)")
    throwsWith(() => diff(t, "relaxed", "0", "1", "0-3"), 2, /from 0 to 2/)
  })

  test("frames of another size or phases of another frame count are not compared", () => {
    const small = loadTheme(tiny({ a: "#000000" }, { angry: [["aa", "aa"]] }))
    assert.match(diffSince(small, loadTheme(tiny({ a: "#000000" }, { angry: [["aaa", "aaa"]] })), "angry", "0", "v1"),
      /sizes differ: 2x2 and 3x2; not compared$/)
    const raw = rawOf("marine")
    raw.phases.tense.frames = raw.phases.angry.frames
    assert.match(diffSince(marine, loadTheme(raw), "tense", "0", "HEAD"), /frame counts differ: 12 at HEAD, 34 now; not compared$/)
    throwsWith(() => diffSince(marine, loadTheme(raw), "tense", "0", "HEAD", "9-3"), 2, /starts after it ends/)
  })

  test("a theme without a sprite is \"no sprite\"", () => {
    throwsWith(() => loadTheme(rawOf("classic")), 1, /^no sprite$/)
    throwsWith(() => loadTheme(tiny({ ab: "#000000" }, { relaxed: [["aa"]] })), 1, /^no sprite$/)
  })
})

describe("grid-inspect: find and palette", () => {
  test("one character is a letter: marine's #", () => {
    const out = find(marine, "#")
    assert.match(out, /^letter # \(#8e1f12\)\n\d+ cells in all/)
    assert.doesNotMatch(out, /^0 cells/m)
  })

  test("anything longer is a palette value as written", () => {
    const shiba = loadTheme(rawOf("shiba"))
    const letters = Object.keys(shiba.palette).filter((k) => shiba.palette[k] === "#1c1c3180")
    assert.ok(letters.length > 0)
    assert.match(find(shiba, "#1c1c3180"), new RegExp("^value #1c1c3180: letters " + letters.map((l) => "\\" + l).join(" ")))
    assert.match(find(marine, "transparent"), /^value transparent: letters \.\n[1-9]\d* cells in all/)
  })

  test("a letter in no frame: 0 cells, and a box for one that is there", () => {
    assert.equal(find(marine, "Z"), "letter Z (not in the palette)\n0 cells in all")
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["aaa", "aba", "abb"]] }))
    assert.equal(find(t, "b"), "letter b (#ffffff)\n3 cells in all\nrelaxed 0: 3 cells, rows 1-2, cols 1-2\n  1,1 2,1 2,2")
  })

  test("columns count as the card reads a row: one UTF-16 unit per cell", () => {
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["a\ud83d\ude00b"]] }))
    assert.match(find(t, "b"), /rows 0-0, cols 3-3/)
  })

  test("palette: one line per letter, counts that add up to every cell", () => {
    const lines = palette(marine).split("\n")
    const keys = Object.keys(marine.palette)
    assert.equal(lines[0], `${keys.length} letters`)
    const cells = { relaxed: 0, tense: 0, angry: 0 }
    for (const line of lines.slice(1, 1 + keys.length)) {
      const m = /relaxed (\d+), tense (\d+), angry (\d+)$/.exec(line)
      cells.relaxed += Number(m[1]); cells.tense += Number(m[2]); cells.angry += Number(m[3])
    }
    assert.deepEqual(cells, { relaxed: 1600, tense: 12 * 1600, angry: 34 * 1600 })
  })
})

describe("grid-inspect: mirror", () => {
  // Only what the relaxed eyes' redraw leaves alone: the axis and the wider bust rows.
  test("the marine's relaxed frame: axis column 19, the bust rows 36-39 centred elsewhere", () => {
    const lines = mirror(marine, "relaxed", "0").split("\n")
    assert.match(lines[1], /^axis: column 19 \(odd width: c -> 38-c\)/)
    assert.equal(lines[2], "rows with another centre: 36 (axis 19.5), 37 (axis 19.5), 38 (axis 19.5), 39 (axis 19.5)")
  })

  test("an odd width: the differing pairs with their lightness; a role or transparent has none", () => {
    const t = loadTheme(tiny({ a: "#ff0000", b: "#000000", c: "accent", ".": "transparent" }, { relaxed: [["aaaaa", "abacc", "aab.a"]] }))
    assert.equal(mirror(t, "relaxed", "0"), [
      "relaxed frame 0 of 1, 5x3, rows 0-2",
      "axis: column 2 (odd width: c -> 4-c), from 3 of 3 rows with a cell",
      "rows with another centre: none",
      "3 pairs differ",
      "1,0: a (#ff0000, L 77) | 1,4: c (accent)",
      "1,1: b (#000000, L 0) | 1,3: c (accent)",
      "2,1: a (#ff0000, L 77) | 2,3: . (transparent)"].join("\n"))
  })

  test("an even width: the axis between two columns; another centre is listed, not hidden", () => {
    const t = loadTheme(tiny({ a: "#ffffff", b: "#000000", ".": "transparent" }, { relaxed: [["abba", "abab", "ab.."]] }))
    assert.equal(mirror(t, "relaxed", "0"), [
      "relaxed frame 0 of 1, 4x3, rows 0-2",
      "axis: between columns 1 and 2 (even width: c -> 3-c), from 2 of 3 rows with a cell",
      "rows with another centre: 2 (axis 0.5)",
      "4 pairs differ",
      "1,0: a (#ffffff, L 255) | 1,3: b (#000000, L 0)",
      "1,1: b (#000000, L 0) | 1,2: a (#ffffff, L 255)",
      "2,0: a (#ffffff, L 255) | 2,3: . (transparent)",
      "2,1: b (#000000, L 0) | 2,2: . (transparent)"].join("\n"))
    assert.match(mirror(t, "relaxed", "0", "0-0"), /from 1 of 1 rows[\s\S]*0 pairs differ$/)
  })

  test("rows with no cell, and bad ranges", () => {
    const t = loadTheme(tiny({ a: "#ffffff", ".": "transparent" }, { relaxed: [["a..", "..."]] }))
    assert.match(mirror(t, "relaxed", "0", "1-1"), /no filled cell in these rows$/)
    throwsWith(() => mirror(marine, "relaxed", "0", "18-17"), 2, /starts after it ends/)
    throwsWith(() => mirror(marine, "relaxed", "0", "0-40"), 2, /from 0 to 39/)
    throwsWith(() => mirror(marine, "relaxed", "1"), 2, /from 0 to 0, not 1/)
  })
})

/**
 * Builds a PNG in memory.
 *
 * @param {number} w Width.
 * @param {number} h Height.
 * @param {function(number, number): number[]} pixel The RGBA of each pixel.
 * @param {{alpha?: boolean, filter?: number, split?: boolean, extra?: boolean, ihdr?: Object<number, number>}} [o]
 *     RGBA or RGB, the filter of every row, image data in two IDAT chunks, an ancillary chunk
 *     before it, and IHDR bytes to overwrite.
 * @returns {Buffer}
 */
function makePng(w, h, pixel, o = {}) {
  const bpp = o.alpha === false ? 3 : 4, stride = w * bpp, filter = o.filter ?? 0
  const rows = []
  let prev = Buffer.alloc(stride)
  for (let y = 0; y < h; y++) {
    const cur = Buffer.alloc(stride)
    for (let x = 0; x < w; x++) pixel(x, y).slice(0, bpp).forEach((v, i) => { cur[x * bpp + i] = v })
    const out = Buffer.alloc(stride + 1)
    out[0] = filter
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter]
      out[i + 1] = (cur[i] - pred) & 255
    }
    rows.push(out)
    prev = cur
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(8), tail = Buffer.alloc(4)
    head.writeUInt32BE(body.length, 0)
    head.write(type, 4, "latin1")
    tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0)
    return Buffer.concat([head, body, tail])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = bpp === 4 ? 6 : 2
  for (const [i, v] of Object.entries(o.ihdr || {})) ihdr[Number(i)] = v
  const z = deflateSync(Buffer.concat(rows)), half = z.length >> 1
  const idat = o.split ? [chunk("IDAT", z.subarray(0, half)), chunk("IDAT", z.subarray(half))] : [chunk("IDAT", z)]
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
                        ...(o.extra ? [chunk("tEXt", Buffer.from("Comment\0x"))] : []), ...idat, chunk("IEND", Buffer.alloc(0))])
}

/**
 * A grey with lightness v and full alpha.
 *
 * @param {number} v The grey level.
 * @returns {number[]}
 */
const grey = (v) => [v, v, v, 255]

describe("grid-inspect: photo", () => {
  const noise = (x, y) => [(x * 37 + y * 11) & 255, (x * 5 + y * 71) & 255, (x * y * 13) & 255, (x * 29 + y) & 255]

  test("decodes RGB and RGBA under each of the five filters, split IDAT, an ancillary chunk", () => {
    for (const alpha of [true, false]) {
      for (let filter = 0; filter <= 4; filter++) {
        const img = decodePng(makePng(7, 5, noise, { alpha, filter, split: true, extra: true }))
        assert.equal(img.w, 7)
        assert.equal(img.h, 5)
        for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) {
          const want = noise(x, y)
          if (!alpha) want[3] = 255
          assert.deepEqual([...img.px.subarray((y * 7 + x) * 4, (y * 7 + x) * 4 + 4)], want, `alpha ${alpha} filter ${filter} at ${x},${y}`)
        }
      }
    }
  })

  // An 8x8 image cut at k=2: cell 0,0 (row, column) is three greys of 100 and one of 20; cell 0,1 has a
  // transparent pixel; the rest is grey 200.
  const img = decodePng(makePng(8, 8, (x, y) => x === 1 && y === 1 ? grey(20) : x < 2 && y < 2 ? grey(100) : x === 2 && y === 0 ? [0, 0, 0, 0] : grey(200)))
  const pal = loadTheme(tiny({ a: "#646464", b: "#141414", c: "accent", ".": "transparent" }, { relaxed: [["ab"]] }))

  test("cells: count, skipped, mean, minimum, percentile, below-count, nearest letters", () => {
    assert.equal(photo(img, { crop: "2,0,0", rows: "0-0", cols: "0-1", below: "50", theme: pal }), [
      "image 8x8, crop k=2 x0=0 y0=0, lightness 0.3R + 0.59G + 0.11B",
      "0,0: 4 px, mean 80, min 20, p10 20, below 50: 1, nearest a (#646464), dark nearest b (#141414)",
      "0,1: 3 px (1 skipped), mean 200, min 200, p10 200, below 50: 0, nearest a (#646464)"].join("\n"))
    assert.equal(photo(img, { crop: "2,0,-2", rows: "0-0", cols: "0-0" }).split("\n")[1], "0,0: 0 px (4 skipped)")
    // Half a cell outside the image, and a crop far outside it that is counted, not walked.
    assert.equal(photo(img, { crop: "2,-1,0", rows: "0-0", cols: "0-0" }).split("\n")[1], "0,0: 2 px (2 skipped), mean 100, min 100, p10 100")
    const far = Date.now()
    assert.equal(photo(img, { crop: "999999,-999999,-999999", rows: "0-0", cols: "0-0" }).split("\n")[1], "0,0: 0 px (999998000001 skipped)")
    assert.ok(Date.now() - far < 1000, "a crop outside the image is not walked")
  })

  test("the 10th percentile, and a fractional crop", () => {
    const ramp = decodePng(makePng(5, 5, (x, y) => grey(y * 5 + x)))
    assert.match(photo(ramp, { crop: "5,0,0", rows: "0-0", cols: "0-0" }), /0,0: 25 px, mean 12, min 0, p10 2$/)
    // k=2.5: column 1 covers pixels 2-4 (floor 2.5 = 2 to floor 5 = 5), row 0 pixels 0-1.
    assert.match(photo(ramp, { crop: "2.5,0,0", rows: "0-0", cols: "1-1" }), /0,1: 6 px, mean 6, min 2, p10 2$/)
  })

  test("a band: one line per column over fractional rows", () => {
    assert.equal(photo(img, { crop: "2,0,0", band: "0.5-1.5", cols: "0-0" }), [
      "image 8x8, crop k=2 x0=0 y0=0, lightness 0.3R + 0.59G + 0.11B",
      "band rows 0.5-1.5 (pixel rows 1-2)",
      "col 0: 4 px, mean 130, min 20, p10 20"].join("\n"))
  })

  test("bad options: status 2", () => {
    for (const crop of ["0,0,0", "a,1,2", "2,1", "2,1.5,0", "-2,0,0"]) throwsWith(() => photo(img, { crop, rows: "0-0", cols: "0-0" }), 2, /--crop must be k,x0,y0/)
    throwsWith(() => photo(img, { crop: "2,0,0", rows: "0-0", band: "0-1", cols: "0-0" }), 2, /either --rows A-B or --band A-B/)
    throwsWith(() => photo(img, { crop: "2,0,0", cols: "0-0" }), 2, /either --rows A-B or --band A-B/)
    throwsWith(() => photo(img, { crop: "2,0,0", rows: "0-0" }), 2, /needs --cols/)
    throwsWith(() => photo(img, { crop: "2,0,0", band: "2-1", cols: "0-0" }), 2, /--band must be/)
    throwsWith(() => photo(img, { crop: "2,0,0", rows: "0-0", cols: "0-0", below: "256" }), 2, /from 0 to 255/)
  })

  test("refused files: status 1", () => {
    const good = makePng(2, 2, () => grey(9))
    const bad = (data, re) => throwsWith(() => decodePng(data), 1, re)
    bad(Buffer.from("GIF89a not a png"), /not a PNG file/)
    bad(good.subarray(0, good.length - 12), /truncated PNG: no IEND/)
    const long = Buffer.from(good)
    long.writeUInt32BE(1 << 30, 8)
    bad(long, /chunk IHDR runs past the end/)
    const critical = Buffer.from(good)
    const at = critical.indexOf("IEND", 0, "latin1")
    critical.write("ABCD", at, "latin1")
    bad(critical, /critical chunk ABCD refused/)
    bad(makePng(2, 2, () => grey(9), { ihdr: { 12: 1 } }), /interlaced PNG refused/)
    bad(makePng(2, 2, () => grey(9), { ihdr: { 8: 16 } }), /bit depth 16 refused/)
    bad(makePng(2, 2, () => grey(9), { ihdr: { 9: 3 } }), /color type 3 refused/)
    const wide = makePng(2, 2, () => grey(9))
    wide.writeUInt32BE(8193, 16)
    bad(wide, /size 8193x2 refused/)
    // Image data that inflates past the size the header gives.
    const big = makePng(4, 4, () => grey(9))
    big.writeUInt32BE(2, 16)
    big.writeUInt32BE(2, 20)
    bad(big, /cannot be inflated, or is larger/)
    const file = join(scratch, "small.png")
    writeFileSync(file, good)
    throwsWith(() => readPng(file, good.length - 1), 1, /bytes, over the/)
    assert.equal(readPng(file).w, 2)
    // Not a regular file: a directory (a device or a fifo is refused the same way, never read).
    throwsWith(() => readPng(scratch), 1, /not a regular file/)
    // A fifo with no writer: refused at once, the open does not wait for one.
    const fifo = join(scratch, "fifo.png")
    execFileSync("mkfifo", [fifo])
    throwsWith(() => readPng(fifo), 1, /not a regular file/)
    throwsWith(() => readPng(join(scratch, "no-such.png")), 1, /cannot read/)
  })
})

describe("grid-inspect: untrusted text", () => {
  test("escape characters in a letter and in a value are printed escaped", () => {
    const t = loadTheme(tiny({ "\u001b": "\u001b[31m", a: "#000000" }, { relaxed: [["a\u001b"]] }))
    for (const out of [show(t, "relaxed", "0"), palette(t), find(t, "\u001b"), find(t, "\u001b[31m")]) {
      assert.doesNotMatch(out, /\u001b/)
      assert.match(out, /\\u001b/)
    }
    assert.equal(safe("ok \u0007"), "ok \\u0007")
  })

  test("palette values named like object properties are plain values", () => {
    const t = loadTheme(tiny({ a: "__proto__", b: "constructor", c: "toString" }, { relaxed: [["abc"]] }))
    assert.match(palette(t), /^a  __proto__  relaxed 1, tense 0, angry 0$/m)
  })

  test("a 40-cell row of printable letters stays 40 characters", () => {
    for (const line of show(marine, "angry", "33").split("\n").slice(3)) assert.equal(line.length, 45)
  })
})

describe("grid-inspect: the script", () => {
  test("no arguments: usage, exit 2", () => {
    const r = run([])
    assert.equal(r.status, 2)
    assert.match(r.stderr, /usage:/)
  })

  test("usage errors: exit 2 with the valid range, no stack trace", () => {
    for (const [args, message] of [
      [["show", "marine", "sleepy", "0"], /unknown phase sleepy: relaxed, tense or angry/],
      [["show", "marine", "tense", "99"], /frame must be a whole number from 0 to 11, not 99/],
      [["show", "marine", "tense", "0", "--rows", "9-3"], /rows range 9-3 starts after it ends \(valid: 0 to 39\)/],
      [["show", "marine", "tense", "0", "--cols", "0-40"], /cols must be a whole number from 0 to 39, not 40/],
      [["show", "marine", "tense", "x"], /frame must be a whole number from 0 to 11, not x/],
      [["show", "../x", "tense", "0"], /theme must be a shipped name or a path ending in \.json/],
      [["find", "marine"], /usage:/],
      [["show", "marine", "tense", "0", "--nope", "1"], /unknown option --nope/]]) {
      const r = run(args)
      assert.equal(r.status, 2, args.join(" "))
      assert.match(r.stderr, message, args.join(" "))
      assert.doesNotMatch(r.stderr, /\n\s+at /, args.join(" "))
    }
  })

  test("mirror and photo as commands", () => {
    assert.equal(run(["mirror", "marine", "relaxed", "0", "--rows", "36-39"]).status, 0)
    assert.equal(run(["mirror", "marine", "relaxed", "0", "--rows", "9-3"]).status, 2)
    const file = join(scratch, "photo.png")
    writeFileSync(file, makePng(8, 8, () => grey(50)))
    const ok = run(["photo", file, "--crop", "2,0,0", "--rows", "0-1", "--cols", "0-1", "--below", "60", "--theme", "marine"])
    assert.equal(ok.status, 0, ok.stderr)
    assert.match(ok.stdout, /^image 8x8[\s\S]*1,1: 4 px, mean 50, min 50, p10 50, below 60: 4, nearest /)
    assert.equal(run(["photo", file, "--crop", "2,0,0", "--rows", "0-1"]).status, 2)
    assert.equal(run(["photo", file, "--rows", "0-1", "--cols", "0-1"]).status, 2)
    const missing = run(["photo", join(scratch, "none.png"), "--crop", "2,0,0", "--rows", "0-1", "--cols", "0-1"])
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /cannot read/)
    writeFileSync(join(scratch, "fake.png"), "not a png")
    assert.equal(run(["photo", join(scratch, "fake.png"), "--crop", "2,0,0", "--rows", "0-1", "--cols", "0-1"]).status, 1)
  })

  test("a refused revision: exit 2", () => {
    for (const rev of ["-p", "HEAD:Logic.js", "HEAD\u0007", ""]) {
      const r = run(["diff", "marine", "tense", "0", "--ref", rev])
      assert.equal(r.status, 2, JSON.stringify(rev))
    }
    assert.equal(run(["diff", ROOT + "themes/marine.json", "tense", "0", "--ref", "HEAD"]).status, 2)
  })

  test("a revision that does not exist: exit 1 with git's message", () => {
    const r = run(["diff", "marine", "tense", "0", "--ref", "no-such-revision"])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /git show no-such-revision:themes\/marine\.json failed: fatal:/)
  })

  test("the theme at HEAD, read by git show, is the committed blob", () => {
    const blob = loadTheme(JSON.parse(execFileSync("git", ["show", "HEAD:themes/marine.json"], { cwd: ROOT, encoding: "utf8" })))
    assert.match(diffSince(blob, blob, "angry", "7", "HEAD"), /^angry: frame 7 at HEAD -> now\n0 cells differ$/)
    // The script compares the blob with the working tree's file: the same text as the pure
    // function on those two, whatever the working tree holds.
    const r = run(["diff", "marine", "angry", "7", "--ref", "HEAD"])
    assert.equal(r.status, 0)
    assert.equal(r.stdout, diffSince(blob, marine, "angry", "7", "HEAD") + "\n")
  })

  test("no sprite: exit 1, for classic and for a user theme the card drops", () => {
    assert.equal(run(["show", "classic", "relaxed", "0"]).status, 1)
    const file = join(scratch, "dropped.json")
    writeFileSync(file, JSON.stringify(tiny({ a: "#000000" }, { relaxed: [["aa", "a"]] })))
    const r = run(["show", file, "relaxed", "0"])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /no sprite/)
  })

  test("git reads the tool's own repository, whatever GIT_DIR a hook exports", () => {
    const r = run(["diff", "marine", "relaxed", "0"], TOOL, scratch, { ...process.env, GIT_DIR: join(scratch, "no-such-repo"), GIT_WORK_TREE: scratch })
    assert.equal(r.status, 0, r.stderr)
    // Any count: the working tree may hold a change to the frame.
    assert.match(r.stdout, /^relaxed: frame 0 at HEAD -> now\n\d+ cells? differ/)
  })

  test("a path with #, ? or % is a file name, not part of a URL", () => {
    for (const name of ["a#b.json", "a?b.json", "100%.json"]) {
      cpSync(ROOT + "themes/marine.json", join(scratch, name))
      const r = run(["show", name, "relaxed", "0"], TOOL, scratch)
      assert.equal(r.status, 0, name + ": " + r.stderr)
    }
    const r = run(["show", "http://example.com/a.json", "relaxed", "0"], TOOL, scratch)
    assert.equal(r.status, 1)
    assert.doesNotMatch(r.stderr, /\n\s+at /)
  })

  test("the same output from another working directory", () => {
    const here = run(["show", "marine", "relaxed", "0"]), there = run(["show", "marine", "relaxed", "0"], TOOL, scratch)
    assert.equal(here.status, 0)
    assert.equal(there.stdout, here.stdout)
  })

  test("in a copy of the repository: frames not compared exit 0, and the stale check warns", () => {
    const copy = join(scratch, "repo")
    for (const p of ["logic", "view", "tools/grid-inspect.mjs", "tools/logic.mjs", "tools/draw-themes.py", "tools/art", "themes"]) cpSync(ROOT + p, join(copy, p), { recursive: true })
    const git = (...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: copy, env: noGit, encoding: "utf8" })
    git("init", "-q")
    git("add", ".")
    git("commit", "-q", "-m", "copy")
    const tool = join(copy, "tools/grid-inspect.mjs")
    assert.equal(run(["show", "marine", "relaxed", "0"], tool, copy).stderr, "")

    const raw = JSON.parse(readFileSync(join(copy, "themes/marine.json"), "utf8"))
    raw.phases.tense.frames = raw.phases.tense.frames.slice(0, 5)
    writeFileSync(join(copy, "themes/marine.json"), JSON.stringify(raw))
    const counted = run(["diff", "marine", "tense", "0"], tool, copy)
    assert.equal(counted.status, 0)
    assert.match(counted.stdout, /frame counts differ: 12 at HEAD, 5 now; not compared/)
    assert.match(counted.stderr, /warning: tools\/draw-themes\.py --check did not pass/)

    const grid = join(copy, "tools/art/marine/relaxed.txt")
    const text = readFileSync(grid, "utf8")
    writeFileSync(grid, (text[0] === "." ? "#" : ".") + text.slice(1))
    git("checkout", "-q", "themes/marine.json")
    for (const theme of ["marine", join(copy, "themes/marine.json")]) {
      const r = run(["show", theme, "relaxed", "0"], tool, copy)
      assert.equal(r.status, 0, theme)
      assert.match(r.stderr, /warning: tools\/draw-themes\.py --check did not pass[\s\S]*marine/, theme)
    }
    const user = join(scratch, "user.json")
    cpSync(join(copy, "themes/marine.json"), user)
    assert.equal(run(["show", user, "relaxed", "0"], tool, copy).stderr, "")
  })
})

describe("grid-inspect: a whole theme against a revision", () => {
  test("in a copy of the repository: frames, fields, palette and other keys", () => {
    const copy = join(scratch, "whole")
    for (const p of ["logic", "view", "tools/grid-inspect.mjs", "tools/logic.mjs", "tools/draw-themes.py", "tools/art", "themes"]) cpSync(ROOT + p, join(copy, p), { recursive: true })
    const git = (...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: copy, env: noGit, encoding: "utf8" })
    git("init", "-q")
    git("add", ".")
    git("commit", "-q", "-m", "copy")
    const tool = join(copy, "tools/grid-inspect.mjs"), file = join(copy, "themes/marine.json")
    const original = readFileSync(file, "utf8")
    /**
     * Runs the whole-theme diff after an edit of the theme's JSON, then puts the file back.
     *
     * @param {(raw: *) => void} edit Changes the parsed theme.
     * @param {string[]} [extra] More arguments.
     * @returns {{status: ?number, stdout: string, stderr: string}}
     */
    const after = (edit, extra = []) => {
      const raw = JSON.parse(original)
      edit(raw)
      writeFileSync(file, JSON.stringify(raw))
      try { return run(["diff", "marine", ...extra], tool, copy, noGit) } finally { writeFileSync(file, original) }
    }
    const t = loadTheme(JSON.parse(original)), counts = { relaxed: t.phases.relaxed.frames.length, tense: t.phases.tense.frames.length, angry: t.phases.angry.frames.length }

    const same = after(() => {})
    assert.equal(same.status, 0, same.stderr)
    assert.equal(same.stdout, ["marine: whole theme at HEAD -> now", `relaxed: ${counts.relaxed} frame${counts.relaxed === 1 ? "" : "s"} at HEAD, ${counts.relaxed} now, unchanged`,
                               `tense: ${counts.tense} frames at HEAD, ${counts.tense} now, unchanged`, `angry: ${counts.angry} frames at HEAD, ${counts.angry} now, unchanged`,
                               "palette: unchanged", "other keys that differ: none", ""].join("\n"))

    const row = t.phases.tense.frames[2][5], other = Object.keys(t.palette).find((k) => k !== row[7])
    const cell = after((raw) => { const f = raw.phases.tense.frames[2]; f[5] = f[5].slice(0, 7) + other + f[5].slice(8) })
    assert.match(cell.stdout, new RegExp(`^tense: ${counts.tense} frames at HEAD, ${counts.tense} now\\n  frame 2: 1 cell differ\\nangry:`, "m"))
    assert.match(cell.stdout, /^relaxed: .*, unchanged$/m)

    const added = after((raw) => raw.phases.angry.frames.push(raw.phases.angry.frames[0]))
    assert.match(added.stdout, new RegExp(`^angry: ${counts.angry} frames at HEAD, ${counts.angry + 1} now\\n  frame ${counts.angry}: added$`, "m"))

    const letter = Object.keys(t.palette).find((k) => /^#[0-9a-f]{6}$/i.test(t.palette[k]))
    const pal = after((raw) => { raw.palette[letter] = raw.palette[letter].toLowerCase() === "#123456" ? "#654321" : "#123456" })
    assert.match(pal.stdout, new RegExp(`^palette:\\n  ${letter}: ${t.palette[letter]} -> #(123456|654321)$`, "m"))

    const ms = after((raw) => { raw.phases.tense.frameMs = 777 })
    assert.match(ms.stdout, new RegExp(`^tense: [^\\n]*now\\n  frameMs: ${t.phases.tense.frameMs} -> 777$`, "m"))

    const caption = after((raw) => { raw.phases.relaxed.caption = "Changed." })
    assert.match(caption.stdout, /^relaxed: [^\n]* now\n  caption: "[^"\n]*" -> "Changed\."\ntense: .*, unchanged$/m)
    assert.match(caption.stdout, /palette: unchanged\nother keys that differ: none\n$/)

    const progress = after((raw) => { raw.progress = raw.progress !== true })
    assert.match(progress.stdout, /other keys that differ: progress\n$/)

    for (const [args, re] of [[["diff", "marine", "--ref", "-p"], /revision -p refused/], [["diff", file], /not a path/], [["diff", "marine", "--bands", "1-2"], /--bands needs one frame/]]) {
      const r = run(args, tool, copy, noGit)
      assert.equal(r.status, 2, args.join(" "))
      assert.match(r.stderr, re, args.join(" "))
    }
    // The 3- and 4-positional forms work as before.
    assert.match(run(["diff", "marine", "tense", "0"], tool, copy, noGit).stdout, /^tense: frame 0 at HEAD -> now\n0 cells differ\n$/)
    assert.match(run(["diff", "marine", "tense", "0", "0"], tool, copy, noGit).stdout, /^tense: frame 0 -> frame 0\n0 cells differ\n$/)
  })
})

describe("grid-inspect: read only", () => {
  test("its imports are only what reading needs", () => {
    const imports = [...readFileSync(TOOL, "utf8").matchAll(/^import (.+) from "([^"]+)"$/gm)].map((m) => m[2] + " " + m[1])
    // ./logic.mjs loads logic/, and reads a file at a revision with `git show`.
    assert.deepEqual(imports.sort(), ["./logic.mjs { L, checkRevision, showAt }", "node:child_process { execFileSync }", "node:fs { closeSync, constants, fstatSync, openSync, readFileSync, readSync }", "node:path { resolve }",
                                      "node:url { fileURLToPath, pathToFileURL }", "node:zlib { inflateSync }"])
  })

  test("the checkout's git status does not change", () => {
    const status = () => execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" })
    const before = status()
    for (const args of [["show", "boss", "angry", "3"], ["diff", "boss", "angry", "1", "2"], ["diff", "shiba", "tense", "4"],
                        ["find", "shiba", "transparent"], ["palette", "boss"], ["mirror", "shiba", "tense", "0"]]) assert.equal(run(args).status, 0, args.join(" "))
    assert.equal(status(), before)
  })
})

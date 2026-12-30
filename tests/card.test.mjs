// The card over time: phases, the bar, input rules, sprite frames.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, T, V, now } from "./helpers.mjs"

describe("phases", () => {
  const s = now + 100_000

  test("boundaries", () => {
    assert.equal(L.phase(s, s - 16_000, 15), "relaxed")
    assert.equal(L.phase(s, s - 15_000, 15), "tense")                                       // threshold edge
    assert.equal(L.phase(s, s - 1, 15), "tense")
    assert.equal(L.phase(s, s, 15), "angry")                                                // start edge
  })

  test("late open, short lead, tense disabled, no start", () => {
    assert.equal(L.phase(s, s + 30_000, 15), "angry")                                       // late open
    assert.equal(L.phase(s, s - 5_000, 15), "tense")                                        // tense longer than lead: opens tense
    assert.equal(L.phase(s, s - 1, 0), "relaxed")                                           // tense disabled
    assert.equal(L.phase(s, s, 0), "angry")
    assert.equal(L.phase(0, now, 15), "relaxed")
  })

  test("progress fill", () => {
    const e = s + 30 * 60_000
    assert.equal(L.progress(s, e, s - 60_000, 60), 0)                                       // window just opened
    assert.equal(L.progress(s, e, s - 15_000, 60), 0.75)
    assert.equal(L.progress(s, e, s - 90_000, 60), 0)                                       // before the window: clamped
    assert.equal(L.progress(s, e, s - 5_000, 0), 1)                                         // no lead
    assert.equal(L.progress(s, e, s + 6 * 60_000, 60), 0.2)                                 // 6 of 30 minutes
    assert.equal(L.progress(s, 0, s + 6 * 60_000, 60), 1)                                   // no end
    assert.equal(L.progress(s, e, e + 60_000, 60), 1)                                       // past the end: clamped
    assert.equal(L.progress(s, e, NaN, 60), 0)
  })
})

describe("room under the countdown", () => {
  test("the sample has the letters of its phase", () => {
    assert.equal(V.countdownSample(T, false), "in 0:01")
    assert.equal(V.countdownSample(T, true), "started 0:01 ago")
  })

  test("only the descent the ink does not reach is free", () => {
    assert.equal(L.unusedDescent(16.8, 0.56), 16)                                            // digits: almost all of it
    assert.equal(L.unusedDescent(16.8, 10.1), 6)                                             // the g of "ago" keeps its room
    assert.equal(L.unusedDescent(16.8, -3), 16)                                              // ink above the line
    assert.equal(L.unusedDescent(16.8, 20), 0)                                               // ink below the descent
    assert.equal(L.unusedDescent(0, 0), 0)
  })
})

describe("the card's input rules", () => {
  test("input is swallowed for the first second only", () => {
    assert.equal(L.isGuarded(now, 0, now, 1000), true)
    assert.equal(L.isGuarded(now, 0, now + 999, 1000), true)
    assert.equal(L.isGuarded(now, 0, now + 1000, 1000), false)
  })

  test("a key pressed while guarded keeps the card guarded until a one-second pause", () => {
    // Typing a space every 300 ms from the moment the card opens: still guarded at 2.1 s.
    assert.equal(L.isGuarded(now, now + 1800, now + 2100, 1000), true)
    assert.equal(L.isGuarded(now, now + 1800, now + 2799, 1000), true)
    assert.equal(L.isGuarded(now, now + 1800, now + 2800, 1000), false)
    assert.equal(L.isGuarded(now, now - 5000, now + 1000, 1000), false)   // an older key than the card does not count
  })

  test("the card closes when the meeting ends, never for one without an end", () => {
    assert.equal(L.isOver(now + 5000, now), false)
    assert.equal(L.isOver(now, now), true)
    assert.equal(L.isOver(now - 1, now), true)
    assert.equal(L.isOver(0, now), false)
  })

  test("Join is the default only for a recognized link", () => {
    assert.equal(L.initialSelection("https://meet.google.com/x", true), 0)
    assert.equal(L.initialSelection("https://evil.example/x", false), 1)
    assert.equal(L.initialSelection("", false), 1)
    assert.equal(L.initialSelection("", true), 1)
  })

  test("arrows and Tab flip the buttons, but there is nothing to flip without a link", () => {
    assert.equal(L.nextSelection(0, "https://meet.google.com/x"), 1)
    assert.equal(L.nextSelection(1, "https://meet.google.com/x"), 0)
    assert.equal(L.nextSelection(1, ""), 1)
    assert.equal(L.nextSelection(0, ""), 0)
  })

  test("Enter never joins without a link", () => {
    assert.equal(L.activation(0, "https://meet.google.com/x"), "join")
    assert.equal(L.activation(1, "https://meet.google.com/x"), "dismiss")
    assert.equal(L.activation(0, ""), "dismiss")
    assert.equal(L.activation(1, ""), "dismiss")
  })
})

describe("the card's monitor", () => {
  const scr = (name, width = 1920, height = 1080) => ({ name, width, height })
  const three = [scr("eDP-1"), scr("DP-4"), scr("HDMI-A-1")]

  test("the focused monitor, then the first", () => {
    assert.equal(L.pickScreen(three, "HDMI-A-1"), 2)        // focus not at 0
    assert.equal(L.pickScreen(three, "DP-9"), 0)            // focus not listed (e.g. just removed)
    assert.equal(L.pickScreen(three, null), 0)              // focus unknown
  })

  test("no monitor", () => {
    assert.equal(L.pickScreen([], "eDP-1"), -1)
    assert.equal(L.pickScreen([], null), -1)
  })

  test("a placeholder screen is never picked", () => {
    assert.equal(L.pickScreen([scr("FALLBACK")], null), -1)                       // only a placeholder
    assert.equal(L.pickScreen([scr("FALLBACK")], "FALLBACK"), -1)
    assert.equal(L.pickScreen([scr("FALLBACK"), scr("eDP-1")], null), 1)          // first real one
    assert.equal(L.pickScreen([scr("FALLBACK"), scr("eDP-1")], "FALLBACK"), 1)    // focus on the placeholder
    assert.equal(L.pickScreen([scr("DP-4", 0, 1080), scr("eDP-1")], "DP-4"), 1)   // zero width
    assert.equal(L.pickScreen([scr("DP-4", 1920, 0), scr("eDP-1")], "DP-4"), 1)   // zero height
    assert.equal(L.pickScreen([scr(""), scr("eDP-1")], null), 1)                  // unnamed
    assert.equal(L.pickScreen([scr("HDMI-A-1"), scr("DP-4")], "DP-4"), 1)         // real connector names
  })

  test("nextScreen: left to right, then top to bottom, wrapping", () => {
    const at = (name, x, y = 0, width = 1920, height = 1080) => ({ name, x, y, width, height })
    assert.equal(L.nextScreen([at("eDP-1", 0)], "eDP-1"), -1)                          // one monitor
    assert.equal(L.nextScreen([], null), -1)
    const two = [at("HDMI-A-1", 1920), at("eDP-1", 0)]
    assert.equal(L.nextScreen(two, "HDMI-A-1"), 1)
    assert.equal(L.nextScreen(two, "eDP-1"), 0)
    const row = [at("R", 3840), at("L", 0), at("M", 1920)]
    assert.equal(L.nextScreen(row, "L"), 2)
    assert.equal(L.nextScreen(row, "M"), 0)
    assert.equal(L.nextScreen(row, "R"), 1)                                             // wraps to the left one
    const four = [at("D", 5760), at("C", 3840), at("B", 1920), at("A", 0)]
    assert.equal(L.nextScreen(four, "C"), 0)
    assert.equal(L.nextScreen(four, "D"), 3)
    assert.equal(L.nextScreen([at("L", -1920), at("eDP-1", 0)], "eDP-1"), 0)           // negative x
    const negative = [at("A", 0), at("Z", -1920), at("M", 1920)]                        // Z first, though named last
    assert.equal(L.nextScreen(negative, "DP-9"), 1)
    assert.equal(L.nextScreen(negative, "Z"), 0)
    const stacked = [at("LOW", 0, 1080), at("UP", 0, 0)]                                // equal x
    assert.equal(L.nextScreen(stacked, "UP"), 0)
    assert.equal(L.nextScreen(stacked, "LOW"), 1)
    assert.equal(L.nextScreen([at("B", 0), at("A", 0)], "A"), 0)                        // same place: by name
    const withPlaceholder = [at("FALLBACK", 0), at("eDP-1", 0), at("DP-4", 1920)]
    assert.equal(L.nextScreen(withPlaceholder, "DP-4"), 1)                              // placeholder skipped
    assert.equal(L.nextScreen(withPlaceholder, "eDP-1"), 2)
    assert.equal(L.nextScreen(withPlaceholder, "FALLBACK"), 1)                          // current is a placeholder
    assert.equal(L.nextScreen([at("FALLBACK", 0), at("eDP-1", 0)], "eDP-1"), -1)        // one real monitor
    assert.equal(L.nextScreen(row, "DP-9"), 1)                                          // unknown: the first in order
    assert.equal(L.nextScreen(row, null), 1)
    assert.equal(L.nextScreen([{ name: "B", width: 1, height: 1 }, at("A", 0)], "A"), 0) // no position counts as 0
  })

  test("isRealScreen", () => {
    assert.equal(L.isRealScreen(scr("eDP-1")), true)
    assert.equal(L.isRealScreen(scr("FALLBACK")), false)
    assert.equal(L.isRealScreen(scr("eDP-1", 0, 0)), false)
    assert.equal(L.isRealScreen({ name: "eDP-1" }), false)                         // no size
    assert.equal(L.isRealScreen(null), false)
  })
})

describe("tense intro: whole or not at all", () => {
  const s = now + 100_000
  // The shipped tense phase: 12 frames of 900 ms, the loop from frame 8, so a 7.2 s intro.
  const shipped = { frames: Array(12).fill(["x"]), frameMs: 900, loopFrom: 8 }
  const intro = 7200

  test("intro length", () => {
    assert.equal(L.tenseIntroMs(shipped), intro)
    assert.equal(L.tenseIntroMs({ ...shipped, loopFrom: 0 }), 0)                              // no intro
    assert.equal(L.tenseIntroMs({ ...shipped, frames: [] }), 0)                               // no sprite
    assert.equal(L.tenseIntroMs(null), 0)
  })

  test("start frame on a clock entry, judged on the schedule", () => {
    const at = (thresholdMs) => L.tenseStartFrame(shipped, L.tenseWindowMs(s, thresholdMs, s - 60_000))
    assert.equal(at(15_000), 0)                                                               // intro fits
    assert.equal(at(3_000), 8)                                                                // does not fit: the loop
    assert.equal(at(7_200), 0)                                                                // exact fit, whatever tick noticed it
    assert.equal(at(7_199), 8)
  })

  test("start frame after a restart inside tense: the real time left", () => {
    assert.equal(L.tenseStartFrame(shipped, L.tenseWindowMs(s, 15_000, s - 4_000)), 8)       // card opens 4 s before
    assert.equal(L.tenseStartFrame(shipped, L.tenseWindowMs(s, 15_000, s - 7_200)), 0)       // new art with room left
    assert.equal(L.tenseWindowMs(s, 15_000, s - 60_000), 15_000)                             // restart older than the boundary
    assert.equal(L.tenseStartFrame(shipped, L.tenseWindowMs(s, 15_000, NaN)), 8)             // no restart time: never a cut intro
  })

  test("themes without an intro start at the first frame", () => {
    assert.equal(L.tenseStartFrame({ ...shipped, loopFrom: 0 }, 1_000), 0)
    assert.equal(L.tenseStartFrame({ frames: [], frameMs: 900, loopFrom: 0 }, 1_000), 0)
    assert.equal(L.tenseStartFrame(null, 1_000), 0)
  })
})

describe("tense threshold with fullTenseIntro", () => {
  const t = (tense, on, introMs, windowMs) => L.tenseThresholdMs(tense, on, introMs, windowMs)

  test("the key off, no intro, or an intro over 15 s keep tenseSeconds", () => {
    assert.equal(t(3, false, 7_200, 60_000), 3_000)                                           // default
    assert.equal(t(3, true, 0, 60_000), 3_000)                                                // no intro
    assert.equal(t(3, true, 60_000, 120_000), 3_000)                                          // long intro not stretched for
    assert.equal(t(3, true, 15_000, 60_000), 15_000)                                          // exactly 15 s stretches
  })

  test("tense off stays off", () => {
    assert.equal(t(0, true, 7_200, 60_000), 0)
    assert.equal(t(0, false, 7_200, 60_000), 0)
  })

  test("stretched to the intro, never before the card", () => {
    assert.equal(t(3, true, 7_200, 60_000), 7_200)                                            // stretched
    assert.equal(t(1, true, 7_200, 60_000), 7_200)                                            // the most it moves: 6.2 s
    assert.equal(t(15, true, 7_200, 60_000), 15_000)                                          // already covered
    assert.equal(t(3, true, 7_200, 5_000), 5_000)                                             // card opens 5 s out: tense at once
    assert.equal(L.tenseStartFrame({ frames: Array(12).fill(["x"]), frameMs: 900, loopFrom: 8 },
                                   L.tenseWindowMs(now + 5_000, 5_000, now)), 8)              // ... in the loop
  })

  test("a card that opens at or after the start is not stretched", () => {
    assert.equal(t(15, true, 7_200, -20_000), 15_000)                                         // preview angry: start 20 s ago
    assert.equal(t(15, true, 7_200, 0), 15_000)
    assert.equal(t(3, true, 7_200, 1), 1)                                                     // 1 ms out: tense at once
  })

  test("a payload without a notice is a new card, even over an open one", () => {
    assert.equal(L.isNewCard(false, null), true)
    assert.equal(L.isNewCard(true, null), true)                                               // test or preview over a card
    assert.equal(L.isNewCard(true, { kind: "changed", fields: ["title"] }), false)           // Service follows its meeting
    assert.equal(L.isNewCard(false, { kind: "moved", closeInSeconds: 10 }), true)
  })

  test("a relaxed scrap under 1 s is skipped, exactly 1 s is kept", () => {
    assert.equal(t(1, true, 7_200, 8_000), 8_000)                                             // 0.8 s of relaxed: opens tense
    assert.equal(t(3, true, 7_200, 8_200), 7_200)                                             // exactly 1 s of relaxed
    assert.equal(t(3, true, 7_200, 8_199), 8_199)
    assert.equal(L.tenseStartFrame({ frames: Array(12).fill(["x"]), frameMs: 900, loopFrom: 8 },
                                   L.tenseWindowMs(now + 8_000, 8_000, now)), 0)              // opens in tense with the whole intro
  })

  test("a mode switch only moves it earlier, while relaxed, when the intro fits", () => {
    const latch = L.latchedTenseThresholdMs
    assert.equal(latch("relaxed", 3_000, 7_200, 7_200, 20_000), 7_200)                       // switch while relaxed
    assert.equal(latch("relaxed", 3_000, 5_000, 7_200, 5_000), 3_000)                        // intro longer than the time left
    assert.equal(latch("relaxed", 7_200, 3_000, 0, 20_000), 7_200)                           // smaller candidate: never later
    assert.equal(latch("tense", 7_200, 3_000, 0, 5_000), 7_200)                              // switch to no sprite in tense
    assert.equal(latch("tense", 3_000, 7_200, 7_200, 20_000), 3_000)
    assert.equal(latch("angry", 3_000, 7_200, 7_200, 20_000), 3_000)
  })
})

describe("sprite frames", () => {
  test("frameAt wraps and tolerates nothing to show", () => {
    const f = ["a", "b", "c"]
    assert.equal(L.frameAt(f, 0), "a")
    assert.equal(L.frameAt(f, 2), "c")
    assert.equal(L.frameAt(f, 3), "a")
    assert.equal(L.frameAt(f, 7), "b")
    assert.equal(L.frameAt(f, -1), "c")
    assert.equal(L.frameAt([], 3), null)
    assert.equal(L.frameAt(null, 0), null)
    assert.equal(L.frameAt(undefined, 0), null)
  })
})

describe("a card set aside", () => {
  const card = (o = {}) => ({ started: true, opened: true, aside: true, returnWhenStarted: true, closesAtMs: 0, ...o })
  test("comes back when its meeting starts, if the config asks", () => {
    assert.equal(L.returnsFromAside(card()), true)
  })
  test("stays for each condition that does not hold, and while it counts down to close", () => {
    for (const k of ["started", "opened", "aside", "returnWhenStarted"])
      assert.equal(L.returnsFromAside(card({ [k]: false })), false, k)
    assert.equal(L.returnsFromAside(card({ closesAtMs: 1_000_000 })), false)
  })
})

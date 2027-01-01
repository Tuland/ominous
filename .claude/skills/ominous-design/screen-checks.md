# Screen checks: what to look at when a text or a control changes

For a change that adds or changes a text, a button or a layout on the card or in the bar panel.
Every entry is a defect that reached a real screenshot and that no test saw. Hints, not rules: the
rule behind them is in Design, "Strong rules" ("What the user has to know or do is on screen,
whole"). A new defect gets an entry here in the same change.

What a test already checks is not here: the lines that must wrap (`tests/style.test.mjs`), the two
lines at most of a panel text and every declared length, in each language (`tests/i18n.test.mjs`), the
texts themselves (`tests/view.test.mjs`).

## Pictures to take

Real ones, from `tools/shoot-card.sh` and `tools/shoot-panel.sh`; a drawing on top of a picture
proves nothing. Take the hard cases, not only the usual one:

- **Card**: a recognized site; an unrecognized one; a host of 2000 characters; a host with a letter
  outside ASCII; before and after the start; with a notice (`changed`); professional and playful;
  with two monitors, so "Next monitor" is there.
- **Panel**: `basic`, `changed`, `file` and `more`; OmaCal not found; a calendar file refused; a
  refused save that names one key, and one that names five. `demo` has no scene for the last three: a
  local edit of `demoStatus` or of the panel's `reply`, undone after and compared with a copy.
- **Each language**: the longest one, not English.
- **Each kind of script**, with `OMINOUS_SHOOT_LANG`: one from right to left (Arabic), one that hangs its letters from a
  line (Hindi); with trial texts in `i18n/`, taken out after, one with digits of its own (Persian) and one without spaces
  (Japanese); and Hebrew, Arabic or Hindi calendar text on an English card.

## On each picture

**SCREEN-01 Out of the frame**
- Seen: "Next monitor" out of the card beside a long host; a tooltip lying on the card's border.
- Check: follow the frame's four sides at full size; the right one first, with the longest text.
- Fix: what does not fit wraps (`Flow`), and the frame grows with its content.

**SCREEN-02 Something covered**
- Seen: a tooltip over the countdown and the caption.
- Check: with the tooltip or the menu open, name every line of the card or panel; one missing is
  covered. Take the picture with the control selected too.
- Fix: a line in the layout in place of a floating text.

**SCREEN-03 One item alone on a new line**
- Seen: after a wrap, "Next monitor" alone under Join and Dismiss.
- Check: in the pictures where something wraps, say why each item is on its line.
- Fix: items that belong together are in one `Row` inside the `Flow`.

**SCREEN-04 Nearer to the wrong thing**
- Seen: the warning about the link closer to the character's caption than to the Join button.
- Check: measure the gap over and under each text; the smaller one is on the side of what it is about.
- Fix: the wide gap goes before the group, not inside it.

**SCREEN-05 Two texts that disagree, or in the wrong order**
- Seen: "save in More settings" over "Not saved: first fix leadSeconds".
- Check: show together every text that can be there together, and read them from the top as orders.
- Fix: what comes first in time comes first on screen.

**SCREEN-06 Centred for one length only**
- Seen: the close button beside a text of two lines right, beside one line 4 px low.
- Check: the shortest and the longest text beside the same control.

**SCREEN-07 The usual case changed too**
- Check: `magick compare -metric AE` between the case that must not change, before and after. With a restart of the
  shell between the two, add `-fuzz 0.5%`: some pixels differ by 1 level of 255 where nothing was changed.

**SCREEN-08 Whole in English, cut in another language**
- Seen: the note under "Picked from", 55 characters in English and one more in Italian: its last word
  ended in "…" beside the scroll bar.
- Check: the longest language, with the panel open enough to show its scroll bar.
- Fix: a `Note`, which wraps, not one elided line.

**SCREEN-09 A sign of ours that another script reads as something else**
- Seen: the "·" between a name and its count, in Persian: the Persian zero is a dot, so "· ۱ / ۲" read as
  10 / 2. In English nothing is wrong, and the string is the one we wanted.
- Check: enlarge each sign that is not a letter (dot, dash, arrow, slash, bar) beside the digits and the
  letters of that script, and ask what else it can be there.
- Fix: another sign in that script (": "), and a line in the test of all the lines ("a line that mixes
  scripts", `tests/view.test.mjs`), so the next text cannot bring it back.

**SCREEN-10 In the wrong order from right to left**
- Seen: the fields of "Changed in your calendar" from the last to the first, in Persian.
- Check: read every list, time and count aloud from the right, beside the same picture in English.
- Fix: `list()` and `line()` of `view/texts.mjs`, never a `join` in the text.

**SCREEN-11 A word broken by the space between its letters**
- Seen: a Hindi calendar name in the headline: the line its letters hang from was cut between one and the next.
- Check: enlarge every spaced text (`font.letterSpacing`) in a script that joins its letters or hangs them from a line.
- Fix: no space there (`hasJoinedLetters`, `logic/values.mjs`).

**SCREEN-12 One control taller than the one beside it**
- Seen: in Hindi, "Join on Meet" 1 px taller than the other two buttons: a name in Latin letters brings a second font
  into the line.
- Check: measure the controls of a row where only one has a name in another script.
- Fix: every button is as tall as with a Latin letter in it (`components/ActionButton.qml`).

## On each text

**WORDS-01 Shown too late**
- Seen: the warning about a link only with Join selected or under the mouse: a click opened the link
  first. How to install OmaCal, only in a tooltip.
- Check: is it there before the action it is about, without the mouse and without a selection?

**WORDS-02 Asks for the wrong thing, or for something impossible**
- Seen: "Add it to joinHosts" about a stranger's site, and for a host too long to be added.
- Check: what happens to someone who does exactly what the text says, with the worst input?

**WORDS-03 A control's name read as a thing**
- Seen: "check the address on Join": Join reads as a site.
- Check: read it as someone who never saw the plugin, then translate the name of the control.
- Fix: say where it is ("below"); or, when the sentence sends the reader to a button or a setting, put
  its name in quotation marks, filled from the control's own text (`NAMED_CONTROLS`,
  `view/panel.mjs`).

**WORDS-04 A second meaning on the same screen**
- Seen: "address" for a site, a few lines under a place that can be a street address.
- Check: look for each noun of the text among the other things on that screen.

**WORDS-05 Another word for the same thing**
- Seen: "changes" for what the panel calls "settings".
- Check: `docs/glossary.md`, and the other texts of the same screen.

**WORDS-06 A closable text that must stay**
- Seen: the question whether long panel texts could be closed. "OmaCal not found", closed, leaves a
  panel that looks fine and no alert.
- Check: is it news of a moment, or something still to do? Only the first can be closed, and after
  it closes the keyboard still works in the panel (`Tab` reaches the next control).

**WORDS-07 A judgement that does not say of what**
- Seen: "Unusual letters in the URL below: it may be fake", put into Italian: the reader asked whether
  the warning was false.
- Check: cover the rest of the screen and ask what is fake, wrong or missing. An "it" is a warning sign.
- Fix: the word beside its thing, and the danger before the reason ("Possible fake URL: unusual
  letters.").

## On each key

For a change to what takes the keyboard in the panel, with real keys in the live panel; a `demo`
refuses every command, so nothing is saved.

**KEYS-01 No one has the keyboard**
- Seen: `Esc` closed the panel, but not after a setting was changed: its row was built again, and the
  window had the keyboard.
- Check: press the key again after a change, after a demo starts, and after closing what had the focus.
- Fix: the panel takes the keyboard when nothing in it has it (`keysLost`).

**KEYS-02 A question answered before it is read**
- Seen, before it shipped: the shell's `ConfirmDialog` opens with the button that runs selected, so
  an `Enter` held on "Reset settings" would have reset everything.
- Check: `Enter` once, twice and held for a second, with the pointer resting where the button appears.
- Fix: Cancel selected at each opening, and `event.isAutoRepeat` ignored.

## Who looks

Whoever made the change misses its defects: the first two rounds of the link's pictures were judged
fine, with a button out of the card and a tooltip on the border. Before calling a layout done, a
reviewer in a separate context gets the pictures alone, with what each shows and no opinion, and
answers with measured pixels. Then check each finding: some describe what is meant to be so.

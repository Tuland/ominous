pragma ComponentBehavior: Bound
import Quickshell
import Quickshell.Io
import QtQuick
import Qt.labs.folderlistmodel
import "components"
import "Logic.js" as Logic

/**
 * The background service: polls OmaCal's offline agenda and summons the Alert overlay when a
 * meeting enters its alert window. No calendar access of its own: OmaCal has already synced
 * everything into its database, and `omacal agenda --json` reads it.
 *
 * In: `shell`, `manifest` and `pluginRegistry` from the plugin host; ominous.json, the state
 * files and the theme folders, all watched; `notePanelRect()` from the bar widget during a demo.
 * Out: `shell.summon` calls; the IPC target `ominous`, and `command()`, `statusObject()` and
 * `demoScene` for the bar panel; writes themes.json, service.json, overrides.json and the mode
 * in state.json.
 *
 * Terms follow docs/glossary.md.
 */
Item {
  id: root

  property string omarchyPath: Quickshell.env("OMARCHY_PATH")
  property var shell: null
  property var manifest: null
  property var pluginRegistry: null

  readonly property string pluginId: (root.manifest && root.manifest.id) || "io.github.tuland.ominous"
  readonly property string configPath: Quickshell.env("HOME") + "/.config/omarchy/ominous.json"

  readonly property string userThemesDir: Quickshell.env("HOME") + "/.config/omarchy/ominous/themes"
  readonly property string shippedThemesDir: decodeURIComponent(Qt.resolvedUrl("themes").toString().replace(/^file:\/\//, ""))
  // state.json holds the mode: the overlay writes it when the card's switch is toggled, this
  // service when the panel or `mode` sets it. Both write the same shape, whole.
  readonly property string stateDir: Quickshell.env("HOME") + "/.local/state/ominous"
  // True once mkdir has run for the state and user themes folders (if it failed, the files
  // report themselves missing): the files inside them take their paths from it, so each one
  // loads and is watched as soon as it can be, with no reload call.
  property bool dirsReady: false
  // Whether the state folder existed before this start (`test -d`): true, false, or null when
  // the check gave no clear answer. With mkdirOk it decides the epoch of a new install.
  property var folderExisted: null
  property bool mkdirOk: false

  // service.json (written only here): the epoch of defaults, the pinned and excluded characters
  // and the strategies' state. The text in memory is the truth; the file catches up.
  property string serviceText: ""
  // Saves of service.json not yet done or failed; a failed read meanwhile is skipped.
  property int serviceSaving: 0
  // The last texts this service wrote or applied: a read that returns one of them (not the
  // current one) is a late echo of an older state, never someone else's edit, and is skipped.
  property var serviceSeen: []
  readonly property var serviceState: Logic.parseServiceState(root.serviceText)
  // Until known, the old defaults: the safe side for an existing user.
  readonly property int epoch: root.serviceState.epoch === null ? 1 : root.serviceState.epoch
  property bool epochKnown: false
  // Each file has loaded or failed at least once.
  property bool configLoaded: false
  property bool stateLoaded: false
  property bool themesLoaded: false
  property bool serviceLoaded: false
  // Nothing alerts, and no command acts, before every file has been read with the right epoch.
  readonly property bool ready: root.epochKnown && root.configLoaded && root.stateLoaded && root.themesLoaded
                                && root.serviceLoaded && root.overridesLoaded && userThemeFiles.status === FolderListModel.Ready
                                && shippedThemeFiles.status === FolderListModel.Ready

  property string configText: ""
  // While the save or `reset "all"` clears the saved files, their writes block (clearSaved).
  property bool clearing: false
  property var clearFailures: []
  property bool saveReadMissing: false
  property bool saveReadFailed: false
  property bool saveWriteFailed: false
  property var config: Logic.normalizeConfig(null, 1)
  // What the last read of ominous.json found wrong: keys Ominous does not use, values it refused,
  // or why the file could not be read. Shown by `status` and in the log, never on the card.
  property var unknownKeys: []
  // The keys ominous.json sets (Logic.parseConfig), for `defaults`.
  property var configSetKeys: []
  property var ignoredValues: []
  property string configError: ""
  property string stateText: ""
  // The mode's saves still on their way, and their texts: a read that returns one of them (not
  // the current text) is stale and skipped. Only one read runs at a time: a change notice during
  // a read marks it stale, and the file is read again (stateGate: reads can finish out of order).
  property int stateSaving: 0
  property var statePending: []
  readonly property string mode: Logic.resolveMode(root.stateText, root.config)

  // overrides.json (written only here): the settings saved from the bar panel or `set`, each over
  // ominous.json's. The echo guard of service.json, without its epoch handling.
  // ponytail: two copies of that guard; extract a component when a third file needs one.
  property string overridesText: ""
  property int overridesSaving: 0
  property var overridesSeen: []
  property bool overridesLoaded: false
  readonly property var overrides: Logic.parseOverrides(root.overridesText)
  // What alerts use: ominous.json (`config`, the file layer) with the panel's values over it.
  readonly property var effectiveConfig: Logic.withOverrides(root.config, root.overrides.values)
  // The `theme` command's choice (themes.json, written only here) over ominous.json's.
  property string themesStateText: ""
  // themes.json texts this run wrote: a late read of one is skipped, as for overrides.json.
  property var themesSeen: []
  readonly property var themeNames: Logic.resolveThemes(root.themesStateText, root.config)
  readonly property string themeError: [professionalTheme.picked.error, playfulTheme.picked.error, root.rotationError]
                                         .filter(function(e) { return e !== "" }).join("; ")
  // The playful strategy, or "" for a fixed playful theme; its pool and the next character.
  readonly property string strategy: Logic.isStrategy(root.themeNames.playful) ? root.themeNames.playful : ""
  // The counts make the folders' contents a dependency of the binding.
  readonly property var catalogNames: root.catalogNamesFor(userThemeFiles.count + shippedThemeFiles.count)
  // The playful characters on disk for the panel and `status`: every theme but the professional
  // one, with where it comes from.
  readonly property var characters: root.characterList(userThemeFiles.count + shippedThemeFiles.count, root.themeNames.professional,
                                                        root.emojiByName)
  // Each playful character's emoji, by name (Logic.themeEmoji), from the watched files below.
  property var emojiByName: ({})
  readonly property var pool: Logic.rotationPool(root.catalogNames, root.themeNames.professional, root.serviceState.exclude)
  property string nextName: ""
  // The time nextName was picked for (Logic.pickTime), so a real card consumes it for that day.
  property real nextAtMs: 0
  property string rotationError: ""
  // The playful character the last summoned card carried, for `status`; and the theme the agenda
  // card on screen carries, so a refresh keeps its character while the next one loads.
  property string cardCharacter: ""
  property var shownPlayful: null
  property var events: []
  // eventKey -> startMs, so a meeting alerts once even though it stays in its
  // window for several ticks. Lost on shell restart, which at worst repeats an
  // alert still inside its window.
  property var fired: ({})
  // eventKey -> startMs of the events whose refusal was logged (Logic.newRefusals), so each
  // gets one journal line; pruned with `fired`.
  property var refusalsLogged: ({})
  // The agenda card on screen, so a refresh can follow its meeting (Logic.followShown), or
  // null. Set only when a summon succeeds; `test` and `preview` clear it.
  property var shown: null
  // The timing and veil the agenda card on screen opened with (Logic.cardTiming), which its
  // updates keep; null without one.
  property var shownTiming: null
  // OmaCal's calendars for the panel (Logic.parseCalendars): cleaned names, never read by an alert.
  property var calendarList: []
  // When the countdown of the card on screen ends (epoch ms), 0 without one; set by summon().
  property real closingUntilMs: 0
  // When the hold of real alerts ends (epoch ms), 0 without one; set by the `hold` command, in
  // memory only, so a shell restart ends it.
  property real holdUntilMs: 0
  // The running demo (`demo`): its scene ("" for none), when it began and when it ends (epoch
  // ms), and the panel's rectangle in a capture once the bar widget reports it (null before).
  // In memory only, so a shell restart ends it.
  property string demoScene: ""
  property real demoStartMs: 0
  property real demoUntilMs: 0
  property var demoPanel: null
  property string lastError: ""
  property real lastFetchMs: 0

  /** Writes a line to the shell's log, prefixed with "ominous:". */
  function log(msg: string): void { console.log("ominous: " + msg) }

  /**
   * Applies ominous.json's text; broken JSON keeps the defaults. Logs one line when the file has
   * unknown keys, refused values or cannot be read, and keeps them for `status`.
   *
   * @param text The file's content.
   */
  function loadConfig(text: string): void {
    root.configText = text
    var r = Logic.parseConfig(text, root.epoch)
    if (r.error) root.log(r.error)
    if (r.unknownKeys.length > 0) root.log("unknown key" + (r.unknownKeys.length > 1 ? "s" : "") + " in ominous.json (ignored): " + r.unknownKeys.map(function(k) { return Logic.quoted(k) }).join(", "))
    if (r.ignored.length > 0) root.log("ominous.json values ignored, the default is used: " + r.ignored.join("; "))
    root.config = r.config
    root.configSetKeys = r.setKeys
    root.unknownKeys = r.unknownKeys
    root.ignoredValues = r.ignored
    root.configError = r.error
  }

  // The epoch decides the defaults of the keys ominous.json leaves out: read it again.
  onEpochChanged: if (root.configLoaded) root.loadConfig(root.configText)

  onOverridesChanged: if (root.overrides.ignored.length > 0) root.log("overrides.json values ignored: " + root.overrides.ignored.join("; "))

  /**
   * Saves overrides.json: memory first (it takes effect now), then the file.
   *
   * @param values The values (Logic.parseOverrides's shape).
   */
  function saveOverrides(values: var): void {
    const text = Logic.overridesText(values)
    if (text === root.overridesText) return
    root.overridesText = text
    root.overridesSaving++
    root.overridesSeen = root.overridesSeen.concat([text]).slice(-8)
    overridesFile.setText(text)
  }

  /**
   * Saves the mode to state.json as the card's switch does: memory first, then the file.
   *
   * @param mode "professional" or "playful".
   */
  function saveMode(mode: string): void { root.saveStateText(JSON.stringify({ mode: mode }) + "\n") }

  /**
   * Saves state.json's text: memory first, then the file, guarded against a late read.
   *
   * @param text The new text.
   */
  function saveStateText(text: string): void {
    root.stateText = text
    root.stateSaving++
    root.statePending = root.statePending.concat([text])
    stateFile.setText(text)
  }

  /**
   * Saves themes.json's text: memory first (it takes effect now), then the file.
   *
   * @param text The new text.
   */
  function saveThemesText(text: string): void {
    root.themesStateText = text
    root.themesSeen = root.themesSeen.concat([text]).slice(-8)
    themesFile.setText(text)
  }

  /**
   * Clears the panel's values, the saved mode and the saved themes, each through its guarded
   * path, with the writes blocking so a failure is known before this returns.
   *
   * @returns The files that could not be cleared.
   */
  function clearSaved(): var {
    root.clearFailures = []
    root.clearing = true
    root.saveOverrides({})
    if (Logic.savedMode(root.stateText) !== "") root.saveStateText("{}\n")
    if (Object.keys(Logic.parseThemeOverrides(root.themesStateText)).length > 0) root.saveThemesText("{}\n")
    root.clearing = false
    return root.clearFailures
  }

  /**
   * Reads a file at once through the save's own FileView.
   *
   * @param path The file.
   * @returns {exists, text, ok}: a missing file is ok, with no text.
   */
  function readNow(path: string): var {
    root.saveReadMissing = false
    root.saveReadFailed = false
    saveFile.path = ""
    saveFile.path = path
    saveFile.reload()
    saveFile.waitForJob()
    const missing = root.saveReadMissing
    return { exists: !missing && !root.saveReadFailed, ok: !root.saveReadFailed, text: missing || root.saveReadFailed ? "" : saveFile.text() }
  }

  /**
   * Writes a file at once through the save's own FileView: with blockWrites, setText returns
   * after the write and its failure (design decision 3, measured).
   *
   * @param path The file; a link is followed.
   * @param text The new text.
   * @returns Whether it was written.
   */
  function writeNow(path: string, text: string): bool {
    saveFile.path = path
    root.saveWriteFailed = false
    saveFile.setText(text)
    saveFile.waitForJob()
    return !root.saveWriteFailed
  }

  /**
   * Puts a text in ominous.json for the save, and into the service at once. A watcher read
   * that started before the write is read again (configGate).
   *
   * @param text The new text.
   * @returns Whether it was written.
   */
  function putConfig(text: string): bool {
    if (!root.writeNow(root.configPath, text)) return false
    root.loadConfig(text)
    return true
  }

  /**
   * `save`: moves the panel's values, the saved mode and the saved themes into ominous.json,
   * keeping the file as it was in ominous.json.bak, and clears them only once the file reads
   * back with the same settings (design decision 3).
   *
   * @returns What was saved, or why nothing was.
   */
  function cmdSave(): string {
    if (root.refused("save")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const now = root.readNow(root.configPath)
    if (!now.ok) return "nothing saved: ominous.json cannot be read"
    if (now.text !== root.configText) return "nothing saved: ominous.json changed since Ominous read it; try again"
    // Too big to parse on the shell's thread: refused before parsing.
    const big = Logic.saveRefusal({ error: "", ignored: [] }, now.text.length)
    if (big !== "") return big
    const parsed = Logic.parseConfig(now.text, root.epoch)
    const refusal = Logic.saveRefusal(parsed, now.text.length)
    if (refusal !== "") return refusal
    const inUse = Logic.inUseConfig(parsed.config, root.overrides.values, root.stateText, root.themesStateText)
    const doc = Logic.saveDocument(now.text, parsed.config, inUse)
    if (doc.changed.length === 0) {
      const none = root.clearSaved()
      return "nothing to save: ominous.json already gives the settings in use" + (none.length > 0 ? "; could not clear " + none.join(", ") : "")
    }
    if (now.exists && !root.writeNow(root.configPath + ".bak", now.text)) return "nothing saved: could not write ominous.json.bak"
    // An atomic write that fails leaves the old file in place (task 1.1).
    const saved = Logic.savedConfigText(doc.object)
    if (!root.putConfig(saved)) return "nothing saved: could not write ominous.json"
    const back = root.readNow(root.configPath)
    const backParsed = Logic.parseConfig(back.text, root.epoch)
    // A file gone, broken or with ignored values does not count as read back.
    const diff = back.exists && Logic.saveRefusal(backParsed, back.text.length) === ""
      ? Logic.settingsDiff(Logic.inUseConfig(backParsed.config, {}, "", ""), inUse) : ["the file"]
    if (diff.length > 0) {
      const restored = root.putConfig(now.exists ? now.text : "{}\n")
      return "nothing saved: ominous.json read back different (" + diff.join(", ") + "); "
        + (restored ? "the old file is back" : "could not put the old file back: it is in ominous.json.bak")
    }
    root.loadConfig(back.text)
    const failed = root.clearSaved()
    return "saved to ominous.json: " + doc.changed.join(", ") + (now.exists ? "; the file as it was is in ominous.json.bak" : "")
      + (failed.length > 0 ? "; could not clear " + failed.join(", ") : "")
  }

  /**
   * Saves service.json: memory first (it takes effect now), then the file.
   *
   * @param st The state (Logic.parseServiceState's shape).
   */
  function saveService(st: var): void {
    const text = Logic.serviceStateText(st)
    if (text === root.serviceText) return
    root.serviceText = text
    root.serviceSaving++
    root.serviceSeen = root.serviceSeen.concat([text]).slice(-8)
    serviceFile.setText(text)
  }

  /**
   * Applies service.json as read. A file without a valid epoch gets one now (Logic.initialEpoch):
   * the latest only once it is saved, epoch 1 otherwise.
   *
   * @param text The file's content, "" when it is missing.
   */
  function applyServiceText(text: string): void {
    root.serviceText = text
    root.serviceSeen = root.serviceSeen.concat([text]).slice(-8)
    root.serviceLoaded = true
    if (root.serviceState.epoch !== null) {
      root.epochKnown = true
      return
    }
    if (root.epochKnown) return
    const r = Logic.initialEpoch(root.folderExisted, root.mkdirOk, text)
    if (!r.save) {
      root.epochKnown = true
      return
    }
    // epochKnown follows onSaved, or onSaveFailed with the old defaults.
    root.saveService(Logic.withState(root.serviceState, { epoch: r.epoch }))
  }

  /**
   * Picks the next playful character again (Logic.nextCharacter) for the time the next card is
   * for, and saves the strategy's state when the pick changed it, so the same state always
   * gives the same character.
   */
  function refreshNext(): void { root.pickNextFrom(root.serviceState) }

  /**
   * Picks the next playful character from a state and saves the result once: refreshNext with
   * the saved state, tick() with the state a real alert just consumed.
   *
   * @param st The state to pick from (Logic.parseServiceState's shape).
   */
  function pickNextFrom(st: var): void {
    if (!root.ready || root.strategy === "") {
      root.nextName = ""
      root.rotationError = ""
      return
    }
    const at = Logic.pickTime(root.events, Date.now(), root.effectiveConfig, root.fired)
    const p = Logic.nextCharacter(st, root.pool, root.strategy, at, Math.random)
    root.saveService(p.state)
    root.nextAtMs = at
    root.nextName = p.name
    root.rotationError = p.error
  }

  onReadyChanged: root.refreshNext()
  onStrategyChanged: root.refreshNext()
  onPoolChanged: root.refreshNext()

  /**
   * The context of the character commands (Logic.RotationContext).
   *
   * @returns The context.
   */
  function rotationContext(): var {
    return { state: root.serviceState, catalog: root.catalogNames, professional: root.themeNames.professional,
             playful: root.themeNames.playful, next: root.nextName }
  }

  /**
   * The context of `defaults` and `adopt`.
   *
   * @returns The context.
   */
  function defaultsContext(): var {
    return { state: root.serviceState, setKeys: root.configSetKeys, savedMode: Logic.savedMode(root.stateText) !== "",
             savedThemes: Logic.parseThemeOverrides(root.themesStateText), panelKeys: Object.keys(root.overrides.values) }
  }

  /** The playful character a card summoned now carries: the next one, or the fixed theme. */
  function playfulName(): string { return root.strategy !== "" ? root.nextName : root.themeNames.playful }

  /** Whether a card can open now: ready, and the playful theme's file loaded (tick() waits the same way). */
  function cardReady(): bool { return root.ready && !playfulTheme.picked.pending }

  /**
   * The playful character on a card summoned now: playfulName, or the fallback the slot sends
   * instead, or "" when even that is missing (pickTheme then sends plain defaults).
   */
  function shownName(): string {
    const error = playfulTheme.picked.error
    if (error === "") return root.playfulName()
    return error.indexOf("default theme unavailable") >= 0 ? "" : Logic.FALLBACK_THEMES.playful
  }

  /**
   * Adds what every alert carries besides the meeting: timing, dimming and the look. Both
   * themes travel with it so the card's switch can flip modes without a round trip to this
   * service.
   *
   * @param p The meeting part of a payload; changed in place.
   * @param playful The playful theme to send instead of the slot's (the card on screen's), or null.
   * @param timing The timing and veil to keep (the card on screen's, Logic.cardTiming), or null.
   * @returns The same object.
   */
  function withLook(p: var, playful: var, timing: var): var {
    var look = Logic.followLook(Logic.look(root.effectiveConfig, root.mode, { professional: professionalTheme.theme, playful: playful || playfulTheme.theme }), timing)
    for (const k in look) p[k] = look[k]
    return p
  }

  /**
   * The full payload for an agenda event.
   *
   * @param ev The event.
   */
  function payloadFor(ev: var): var { return root.withLook(Logic.eventPayload(ev), null, null) }

  /**
   * Opens the overlay with a payload, and notes when its countdown ends (Logic.closingUntil).
   *
   * @param payload The payload object.
   * @returns Whether the shell accepted it.
   */
  function summon(payload: var): bool {
    if (!root.shell || typeof root.shell.summon !== "function") {
      root.log("shell cannot summon overlays")
      return false
    }
    const ok = root.shell.summon(root.pluginId, JSON.stringify(payload)) === true
    if (ok) root.closingUntilMs = Logic.closingUntil(payload, Date.now())
    return ok
  }

  /**
   * Alerts for the next due event, if any, unless a hold or a closing card holds alerts. The
   * first run after a hold ends follows the agenda card first. Runs every 5 s.
   */
  function tick(): void {
    // First: a demo ends on time, even while a hold returns early below.
    if (root.demoScene !== "" && Logic.holdLeft(root.demoUntilMs, Date.now()) === 0) root.endDemo()
    if (!root.ready) return
    for (const r of Logic.newRefusals(root.events, Date.now(), root.effectiveConfig, root.refusalsLogged))
      root.log("no alert for event " + Logic.quoted(r.eventId) + ": " + r.reason)
    if (Logic.holdsAlerts(root.holdUntilMs, null, Date.now())) return
    if (root.holdUntilMs !== 0) {
      root.holdUntilMs = 0
      root.follow()
    }
    // A closing card's note stays readable: new alerts wait for its countdown.
    if (Logic.holdsAlerts(root.closingUntilMs, root.overlayOpen(), Date.now())) return
    // The next character is picked for the event about to alert; while its file loads the event
    // is not claimed, so the next tick opens it with the right character.
    root.refreshNext()
    if (playfulTheme.picked.pending) return
    var ev = Logic.claimDue(root.events, Date.now(), root.effectiveConfig, root.fired)
    if (!ev) return
    const character = root.playfulName()
    const shownCharacter = root.shownName()
    const playful = playfulTheme.theme
    const payload = root.payloadFor(ev)
    const ok = root.summon(payload)
    if (ok) {
      root.shown = Logic.shownFor(ev, root.effectiveConfig)
      root.shownTiming = Logic.cardTiming(payload)
      root.shownPlayful = playful
      root.cardCharacter = shownCharacter
      // One save for the used-up character and the next pick, so no half-way state reaches the file.
      if (root.strategy !== "")
        root.pickNextFrom(Logic.consumeCharacter(root.serviceState, root.pool, root.strategy, character, root.nextAtMs, Math.random))
    }
    root.log("alert for event " + Logic.quoted(ev.eventId) + (ok ? "" : " (summon failed)"))
  }

  /**
   * Whether the overlay is on screen, or null when the shell cannot tell.
   *
   * @returns true, false or null.
   */
  function overlayOpen(): var {
    return root.shell && typeof root.shell.isPluginOpen === "function" ? root.shell.isPluginOpen(root.pluginId) === true : null
  }

  /**
   * After a refresh, makes the agenda card on screen follow its meeting: Logic.followShown
   * decides, this applies. A failed summon hides the card, so the old meeting never stays.
   * During a hold the card is only forgotten when closed; tick() follows again when it ends.
   */
  function follow(): void {
    const now = Date.now()
    const r = Logic.followShown(root.shown, root.overlayOpen(), root.events, now, Logic.holdsAlerts(root.holdUntilMs, null, now))
    if (r.action === "keep") return
    if (r.action === "update" && root.summon(root.withLook(r.payload, root.shownPlayful, root.shownTiming))) {
      root.shown = r.next
      return
    }
    if (r.action !== "forget" && root.shell && typeof root.shell.hide === "function") root.shell.hide(root.pluginId)
    root.shown = null
  }

  /** Forgets alerts, and logged refusals, older than a day. */
  function prune(): void {
    Logic.pruneFired(root.fired, Date.now())
    Logic.pruneFired(root.refusalsLogged, Date.now())
  }

  ReadGate { id: configGate; view: configFile }

  /**
   * One read of a watched file at a time: a change notice during a read marks it stale, and the
   * file is read again once it ends. Reads can finish out of order: a read that started before a
   * write never has the last word (the save, the overlay's mode, the theme choice).
   *
   * In: `view`, the FileView it reads; it starts reading as its path is set.
   */
  component ReadGate: QtObject {
    property FileView view: null
    property bool reading: true
    property bool stale: false

    /** Reads the file again, or marks the read on its way stale. */
    function read(): void {
      if (reading) {
        stale = true
        return
      }
      reading = true
      view.reload()
    }

    /**
     * Ends a read: false when it was stale, and a new read has started instead.
     *
     * @returns Whether the result may be applied.
     */
    function done(): bool {
      reading = false
      if (!stale) return true
      stale = false
      read()
      return false
    }
  }

  FileView {
    id: configFile
    path: root.configPath
    watchChanges: true
    printErrors: false
    onFileChanged: configGate.read()
    onLoaded: {
      if (!root) return
      if (!configGate.done()) return
      root.configLoaded = true
      root.loadConfig(text())
    }
    // A missing file is the normal case: the defaults, silently. Any other failure
    // (permissions, a directory) is reported, as a broken file is.
    onLoadFailed: function(error) {
      if (!root) return
      if (!configGate.done()) return
      root.loadConfig("")
      root.configLoaded = true
      if (error !== FileViewError.FileNotFound) {
        root.configError = "config cannot be read, using defaults"
        root.log(root.configError)
      }
    }
  }

  // The save's own reads and writes of ominous.json and its backup, all blocking (cmdSave).
  FileView {
    id: saveFile
    blockAllReads: true
    blockWrites: true
    atomicWrites: true
    printErrors: false
    onLoadFailed: function(error) {
      if (!root) return
      if (error === FileViewError.FileNotFound) root.saveReadMissing = true
      else root.saveReadFailed = true
    }
    onSaveFailed: {
      if (!root) return
      root.saveWriteFailed = true
    }
  }

  // Before anything is created: did the state folder exist? Every version since 0.2.0 creates
  // it at start, so it tells an upgrade from a new install (Logic.initialEpoch). Then the mkdir.
  // A process that cannot start never exits: `started` tells that case, and the next step runs
  // anyway (folder unknown: epoch 1; mkdir not done: the files report themselves missing).
  Process {
    property bool didStart: false
    command: ["test", "-d", root.stateDir]
    running: true
    onStarted: didStart = true
    onRunningChanged: if (root && !running && !didStart) {
      root.log("could not check whether " + root.stateDir + " existed: the old defaults (epoch 1)")
      makeDirs.running = true
    }
    onExited: function(exitCode) {
      if (!root) return
      root.folderExisted = exitCode === 0 ? true : exitCode === 1 ? false : null
      makeDirs.running = true
    }
  }

  // A file can only be watched once its directory exists, so create the state
  // and the user themes directories up front; the files follow `dirsReady`.
  Process {
    id: makeDirs
    property bool didStart: false
    command: ["mkdir", "-p", root.stateDir, root.userThemesDir]
    onStarted: didStart = true
    onRunningChanged: if (root && !running && !didStart && !root.dirsReady) {
      root.log("could not start mkdir for " + root.stateDir)
      root.dirsReady = true
    }
    // Set on failure too: the files then report themselves missing, and the service still runs.
    // Every onExited, onLoaded, onLoadFailed and onSaveFailed starts with `if (!root) return`: the
    // shell rebuilds plugins on a reload, and an instance destroyed mid-read still gets its callback.
    onExited: function(exitCode) {
      if (!root) return
      if (exitCode !== 0) root.log("could not create " + root.stateDir + " or " + root.userThemesDir)
      root.mkdirOk = exitCode === 0
      root.dirsReady = true
    }
  }

  ReadGate { id: stateGate; view: stateFile }

  FileView {
    id: stateFile
    path: root.dirsReady ? root.stateDir + "/state.json" : ""
    watchChanges: true
    atomicWrites: true
    blockWrites: root.clearing
    printErrors: false
    onFileChanged: stateGate.read()
    // Another writer (the overlay) is applied at once; only a stale text of ours is skipped.
    onLoaded: {
      if (!root) return
      if (!stateGate.done()) return
      const t = text()
      root.stateLoaded = true
      if (t !== root.stateText && root.statePending.indexOf(t) >= 0) return
      root.stateText = t
    }
    // A failed read while a save is on its way is the save's swap, not a deleted file.
    onLoadFailed: {
      if (!root) return
      if (!stateGate.done()) return
      root.stateLoaded = true
      if (root.stateSaving > 0) return
      root.stateText = ""
    }
    onSaved: {
      if (!root) return
      root.stateSaving = Math.max(0, root.stateSaving - 1)
      root.statePending = root.statePending.slice(1)
    }
    onSaveFailed: {
      if (!root) return
      root.stateSaving = Math.max(0, root.stateSaving - 1)
      root.statePending = root.statePending.slice(1)
      root.log("could not save the mode")
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["state.json"])
    }
  }

  FileView {
    id: overridesFile
    path: root.dirsReady ? root.stateDir + "/overrides.json" : ""
    watchChanges: true
    atomicWrites: true
    blockWrites: root.clearing
    printErrors: false
    onFileChanged: reload()
    // A read of an older state of ours is skipped, as for service.json.
    onLoaded: {
      if (!root) return
      const t = text()
      root.overridesLoaded = true
      if (t !== root.overridesText && (root.overridesSaving > 0 || root.overridesSeen.indexOf(t) >= 0)) return
      root.overridesText = t
    }
    // A missing file is the normal case: no panel values. A failed read during a save is its swap.
    onLoadFailed: {
      if (!root) return
      root.overridesLoaded = true
      if (root.overridesSaving > 0) return
      root.overridesText = ""
    }
    onSaved: {
      if (!root) return
      root.overridesSaving = Math.max(0, root.overridesSaving - 1)
    }
    // The value stays in memory for this run; only the file is behind.
    onSaveFailed: {
      if (!root) return
      root.overridesSaving = Math.max(0, root.overridesSaving - 1)
      root.log("could not save " + root.stateDir + "/overrides.json")
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["overrides.json"])
    }
  }

  ReadGate { id: themesGate; view: themesFile }

  FileView {
    id: themesFile
    path: root.dirsReady ? root.stateDir + "/themes.json" : ""
    watchChanges: true
    atomicWrites: true
    blockWrites: root.clearing
    printErrors: false
    onFileChanged: themesGate.read()
    // A read of an older text of ours is skipped, as for overrides.json.
    onLoaded: {
      if (!root) return
      if (!themesGate.done()) return
      const t = text()
      root.themesLoaded = true
      if (t !== root.themesStateText && root.themesSeen.indexOf(t) >= 0) return
      root.themesStateText = t
    }
    onLoadFailed: {
      if (!root) return
      if (!themesGate.done()) return
      root.themesStateText = ""
      root.themesLoaded = true
    }
    onSaveFailed: {
      if (!root) return
      root.log("could not save the theme choice")
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["themes.json"])
    }
  }

  FileView {
    id: serviceFile
    path: root.dirsReady ? root.stateDir + "/service.json" : ""
    watchChanges: true
    atomicWrites: true
    printErrors: false
    onFileChanged: reload()
    // A read of an older state of ours is skipped: the newest is already in memory. While a save
    // is on its way any other text is skipped too; the save's change notice reads the file again.
    onLoaded: {
      if (!root) return
      const t = text()
      if (t !== root.serviceText && (root.serviceSaving > 0 || root.serviceSeen.indexOf(t) >= 0)) return
      root.applyServiceText(t)
    }
    // A failed read while a save is on its way is the save's swap, not a deleted file.
    onLoadFailed: {
      if (!root) return
      if (root.serviceSaving > 0) return
      root.applyServiceText("")
    }
    onSaved: {
      if (!root) return
      root.serviceSaving = Math.max(0, root.serviceSaving - 1)
      root.epochKnown = true
    }
    // A new install whose first save fails keeps the old defaults for this run (epoch 1).
    onSaveFailed: {
      if (!root) return
      root.serviceSaving = Math.max(0, root.serviceSaving - 1)
      root.log("could not save " + root.stateDir + "/service.json")
      if (!root.epochKnown) {
        root.serviceText = ""
        root.epochKnown = true
      }
    }
  }

  // Both theme folders, kept current by the models themselves, for `themes` and `theme`.
  FolderListModel {
    id: userThemeFiles
    folder: root.dirsReady ? "file://" + encodeURI(root.userThemesDir) : ""
    nameFilters: ["*.json"]
    showDirs: false
  }

  FolderListModel {
    id: shippedThemeFiles
    folder: Qt.resolvedUrl("themes")
    nameFilters: ["*.json"]
    showDirs: false
  }

  /**
   * The file names a folder model lists.
   *
   * @param model A FolderListModel.
   * @returns The names, as a list of strings.
   */
  function fileNames(model: var): var {
    var out = []
    for (let i = 0; i < model.count; i++) out.push(model.get(i, "fileName"))
    return out
  }

  /**
   * The theme names on disk, for a binding that passes the folders' file count.
   *
   * @param files The number of files in both folders; only read so the binding follows them.
   * @returns The names.
   */
  function catalogNamesFor(files: int): var { return root.themeCatalog().map(function(t) { return t.name }) }

  /**
   * The playful characters on disk, for a binding that passes the folders' file count.
   *
   * @param files The number of files in both folders; only read so the binding follows them.
   * @param professional The professional theme, left out.
   * @param emoji The emoji by name; "" or missing for none.
   * @returns A list of { name, emoji, source }; strategy names are not characters.
   */
  function characterList(files: int, professional: string, emoji: var): var {
    return root.themeCatalog().filter(function(t) { return t.name !== professional && !Logic.isStrategy(t.name) })
                              .map(function(t) { return { name: t.name, emoji: emoji[t.name] || "", source: t.source } })
  }

  /**
   * Records one character's emoji, as its file is read.
   *
   * @param name The theme name.
   * @param emoji Its emoji, or "".
   */
  function setEmoji(name: string, emoji: string): void {
    if ((root.emojiByName[name] || "") === emoji) return
    var next = {}
    for (const k in root.emojiByName) next[k] = root.emojiByName[k]
    next[name] = emoji
    root.emojiByName = next
  }

  /**
   * The themes on disk, for a binding that passes the folders' file count.
   *
   * @param files The number of files in both folders; only read so the binding follows them.
   * @returns The catalog (Logic.themeCatalog).
   */
  function catalogFor(files: int): var { return root.themeCatalog() }

  /** The themes on disk (see Logic.themeCatalog). */
  function themeCatalog(): var { return Logic.themeCatalog(root.fileNames(userThemeFiles), root.fileNames(shippedThemeFiles)) }

  // One watched file per theme on disk, the user's where there is one, for the panel's emoji.
  Repeater {
    // The counts make the folders' contents a dependency of the model.
    model: root.dirsReady ? root.catalogFor(userThemeFiles.count + shippedThemeFiles.count) : []
    delegate: ThemeFile {
      id: emojiFile
      required property var modelData
      path: (emojiFile.modelData.source.indexOf("user") === 0 ? root.userThemesDir : root.shippedThemesDir)
            + "/" + emojiFile.modelData.name + ".json"
      onEmojiChanged: root.setEmoji(emojiFile.modelData.name, emojiFile.emoji)
    }
  }

  ThemeSlot {
    id: professionalTheme
    mode: "professional"
    name: root.themeNames.professional
    userDir: root.dirsReady ? root.userThemesDir : ""
    shippedDir: root.shippedThemesDir
  }

  ThemeSlot {
    id: playfulTheme
    mode: "playful"
    // Empty until ready, so a strategy name is never looked up as a file.
    name: root.ready ? root.playfulName() : ""
    userDir: root.dirsReady ? root.userThemesDir : ""
    shippedDir: root.shippedThemesDir
  }

  onThemeErrorChanged: if (root.themeError !== "") root.log(root.themeError)

  Process {
    id: agenda
    // OmaCal runs bounded in memory and time, and at most 1 MiB and one byte of its output reaches the shell (Logic.AGENDA_COMMAND).
    command: Logic.AGENDA_COMMAND
    stdout: StdioCollector { id: agendaOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      const r = Logic.readAgenda(root.events, agendaOut.text, exitCode)
      root.events = r.events
      root.lastError = r.error
      if (r.error !== "") {
        root.log(r.error)
        return
      }
      root.lastFetchMs = Date.now()
      root.follow()
      root.tick()
    }
  }

  // OmaCal's calendars, for the panel's Calendars menu: read at start and when the panel asks.
  Process {
    id: calendarsProc
    command: Logic.CALENDARS_COMMAND
    running: true
    stdout: StdioCollector { id: calendarsOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      if (exitCode !== 0) {
        root.log("omacal calendars exited with " + exitCode)
        return
      }
      root.calendarList = Logic.parseCalendars(calendarsOut.text)
    }
  }

  Timer {
    interval: 60000
    running: true
    repeat: true
    triggeredOnStart: true
    onTriggered: {
      if (!agenda.running) agenda.running = true
      root.prune()
    }
  }

  // Wall-clock check every few seconds against the cached agenda, so the alert
  // lands within 5 s of its lead time even though the agenda is read once a
  // minute.
  Timer {
    interval: 5000
    running: true
    repeat: true
    onTriggered: root.tick()
  }

  // ---- Commands: the IPC handlers below and the bar panel (command()) call the same functions.

  /** `test`: a synthetic meeting 60 s out, no calendar needed; shows the next character without using it up. */
  function cmdTest(): string {
    if (root.refused("test")) return Logic.DEMO_REFUSAL
    if (!root.cardReady()) return "not ready yet, try again"
    var now = Date.now()
    const ok = root.summon(root.withLook({ title: "Ominous test meeting", startMs: now + 60000, endMs: now + 30 * 60000,
                                           location: "Nowhere in particular", calendar: "test",
                                           url: "https://meet.google.com/" }, null, null))
    if (ok) {
      root.shown = null
      root.cardCharacter = root.shownName()
    }
    return ok ? "ok" : "failed"
  }

  /**
   * `preview`: holds the card in one phase (Logic.previewPayload).
   *
   * @param spec "<phase> [mode] [title...]".
   */
  function cmdPreview(spec: string): string {
    if (root.refused("preview")) return Logic.DEMO_REFUSAL
    if (!root.cardReady()) return "not ready yet, try again"
    var r = Logic.previewPayload(spec, Date.now())
    if (r.error) return r.error
    var p = root.withLook(r.payload, null, null)
    for (const k in r.overrides) p[k] = r.overrides[k]
    const ok = root.summon(p)
    if (ok) {
      root.shown = null
      root.cardCharacter = root.shownName()
    }
    return ok ? "ok" : "failed"
  }

  /** `themes`: every theme on disk, where it comes from, which mode uses it, and the pool. */
  function cmdThemes(): string {
    if (!root.ready) return "not ready yet, try again"
    return Logic.formatThemeList(root.themeCatalog(), root.themeNames, { exclude: root.serviceState.exclude, next: root.nextName })
  }

  /** `next`: the playful character the next real card will show (with a strategy). */
  function cmdNext(): string {
    if (!root.ready) return "not ready yet, try again"
    root.refreshNext()
    return Logic.formatNext(Logic.nextCommand("next", "", root.rotationContext()), root.themeNames.playful)
  }

  /**
   * `pin`: a character for the next real card; a repeat is allowed.
   *
   * @param spec A theme name.
   */
  function cmdPin(spec: string): string {
    if (root.refused("pin")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    root.refreshNext()
    const d = Logic.nextCommand("pin", spec, root.rotationContext())
    if (d.state) {
      root.saveService(d.state)
      root.refreshNext()
    }
    return Logic.formatNext(d, root.themeNames.playful)
  }

  /**
   * `excluded`, `exclude` and `include`: the themes kept out of the pool; at least two stay in.
   *
   * @param verb "excluded", "exclude" or "include".
   * @param spec A theme name, or "" for `excluded`.
   */
  function cmdExclude(verb: string, spec: string): string {
    if (root.refused(verb)) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const d = Logic.excludeCommand(verb, spec, root.rotationContext())
    if (d.state) root.saveService(d.state)
    return Logic.formatExclude(d)
  }

  /**
   * `defaults` and `adopt`: what newer defaults would change, and moving to an epoch.
   *
   * @param verb "defaults" or "adopt".
   * @param spec For "adopt": "latest" or an epoch number.
   */
  function cmdDefaults(verb: string, spec: string): string {
    if (root.refused(verb)) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const d = Logic.defaultsCommand(verb, spec, root.defaultsContext())
    if (d.state) root.saveService(d.state)
    return Logic.formatDefaults(d)
  }

  /**
   * `theme`: a theme or strategy per mode, saved to themes.json; applies from the next alert.
   *
   * @param spec "<name> [mode]" or "reset [mode]".
   */
  function cmdTheme(spec: string): string {
    // Before the folders are ready the state file has no path, so a write would be lost, and
    // the theme folders may not be listed yet, so a theme would be "not found". A folder that
    // does not exist ends Ready too, so this never waits forever.
    if (root.refused("theme")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    var names = root.themeCatalog().map(function(t) { return t.name })
    var r = Logic.themeCommand(spec, Logic.parseThemeOverrides(root.themesStateText), names, root.mode)
    if (r.error) return r.error
    root.saveThemesText(JSON.stringify(r.overrides) + "\n")
    return r.message
  }

  /**
   * `set`: one setting saved from a terminal, as the panel saves it (Logic.setCommand).
   *
   * @param spec "<key> <value>".
   */
  function cmdSet(spec: string): string {
    if (root.refused("set")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const r = Logic.setCommand(spec, root.overrides.values, root.config)
    if (r.values) root.saveOverrides(r.values)
    return r.message
  }

  /**
   * `reset`: drops a setting saved from the panel (Logic.resetCommand); `reset "all"` clears the
   * panel's values, the saved mode and the saved themes.
   *
   * @param spec The key, or "all".
   */
  function cmdReset(spec: string): string {
    if (root.refused("reset")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const r = Logic.resetCommand(spec, root.overrides.values)
    if (r.all) {
      const failed = root.clearSaved()
      return failed.length > 0 ? "could not clear " + failed.join(", ") + "; the rest is " + r.message : r.message
    }
    if (r.values) root.saveOverrides(r.values)
    return r.message
  }

  /**
   * `mode`: the mode for the next alerts, saved to state.json as the card's switch saves it.
   *
   * @param spec "professional" or "playful".
   */
  function cmdMode(spec: string): string {
    if (root.refused("mode")) return Logic.DEMO_REFUSAL
    if (!root.ready) return "not ready yet, try again"
    const r = Logic.modeCommand(spec)
    if (r.error) return r.error
    if (r.mode !== root.mode || Logic.savedMode(root.stateText) !== r.mode) root.saveMode(r.mode)
    return "mode: " + r.mode + "; applies from the next alert"
  }

  /**
   * `hold`: holds real alerts for a while, for development captures (Logic.holdCommand).
   *
   * @param spec The seconds.
   */
  function cmdHold(spec: string): string {
    const r = Logic.holdCommand(spec, Date.now())
    if (r.error) return r.error
    root.holdUntilMs = r.untilMs
    if (r.untilMs === 0) root.follow()
    return r.message
  }

  /**
   * `demo`: the bar panel with synthetic data and a scene's look for a while, for captures of
   * the panel (Logic.demoCommand); `demo 0` ends it. A new demo replaces the scene and the time.
   *
   * @param spec "<scene> <seconds>" or "0".
   * @returns What happens, or why the argument is refused.
   */
  function cmdDemo(spec: string): string {
    const r = Logic.demoCommand(spec)
    if (r.error) return r.error
    if (r.scene === "") {
      root.endDemo()
      return "demo ended"
    }
    const now = Date.now()
    root.demoStartMs = now
    root.demoUntilMs = now + r.seconds * 1000
    root.demoScene = r.scene
    return "ok"
  }

  /** Ends the demo, if one runs: the bar widget that holds it closes its panel. */
  function endDemo(): void {
    root.demoScene = ""
    root.demoStartMs = 0
    root.demoUntilMs = 0
    root.demoPanel = null
  }

  /**
   * Whether a command is refused now: a demo runs and the command changes something
   * (Logic.demoRefuses).
   *
   * @param verb The command.
   * @returns Whether to refuse it.
   */
  function refused(verb: string): bool { return root.demoScene !== "" && Logic.demoRefuses(verb) }

  /**
   * Notes where the bar widget holding the demo shows its panel card, for `status`; ignored
   * when no demo runs.
   *
   * @param rect The card's rectangle on its screen, logical pixels; null while it is not settled.
   * @param radius The card's corner radius, logical pixels.
   * @param ratio The screen's devicePixelRatio.
   * @param monitor The screen's name.
   */
  function notePanelRect(rect: var, radius: real, ratio: real, monitor: string): void {
    root.demoPanel = root.demoScene !== "" && rect ? Logic.demoPanelRect(rect, radius, ratio, monitor) : null
  }

  /** `config`: ominous.json's values with the defaults filled in; panel values named at the top. */
  function cmdConfig(): string {
    if (!root.ready) return "not ready yet, try again"
    return Logic.formatConfig(root.config, root.unknownKeys, root.ignoredValues, root.overrides.values)
  }

  /**
   * `calendars`: reads OmaCal's calendar list again, for the panel's menu; status has it after.
   *
   * @returns What happens.
   */
  function cmdCalendars(): string {
    if (root.refused("calendars")) return Logic.DEMO_REFUSAL
    if (!calendarsProc.running) calendarsProc.running = true
    return "reading the calendars"
  }


  /**
   * What `status` prints, as an object: the bar panel binds to it. Never a meeting title; during
   * a demo, the demo's fixed values (Logic.demoStatus).
   *
   * @returns The status.
   */
  function statusObject(): var {
    const now = Date.now()
    const hold = Logic.holdLeft(root.holdUntilMs, now)
    // During a demo, a status of fixed values only: nothing of the user's reaches it.
    if (root.demoScene !== "")
      return Logic.demoStatus(root.demoScene, { ready: root.ready, holdSeconds: hold, demoStartMs: root.demoStartMs,
                                                demoSeconds: Logic.holdLeft(root.demoUntilMs, now), demoPanel: root.demoPanel })
    var s = Logic.statusSnapshot(root.events, root.effectiveConfig, now)
    return {
      ready: root.ready,
      config: root.effectiveConfig,
      sources: Logic.configSources(root.configSetKeys, root.overrides.values, Logic.savedMode(root.stateText) !== "",
                                   Logic.parseThemeOverrides(root.themesStateText)),
      overrides: root.overrides.values,
      fileValues: Logic.fileValues(root.config),
      ignoredOverrides: root.overrides.ignored,
      unknownKeys: root.unknownKeys,
      ignoredValues: root.ignoredValues,
      configError: root.configError,
      mode: root.mode,
      themes: root.themeNames,
      themeError: root.themeError,
      defaults: { epoch: root.epoch, latest: Logic.LATEST_EPOCH, known: root.epochKnown },
      strategy: root.strategy,
      next: root.nextName,
      excluded: root.serviceState.exclude,
      characters: root.characters,
      calendarList: root.calendarList,
      cardCharacter: root.cardCharacter,
      events: s.events,
      upcomingAlertable: s.upcomingAlertable,
      nextStart: s.nextStart,
      lastFetch: root.lastFetchMs ? new Date(root.lastFetchMs).toISOString() : null,
      lastError: root.lastError,
      holdSeconds: hold,
      demoScene: "",
      demoSeconds: 0,
      demoPanel: null
    }
  }

  /**
   * The commands the bar panel sends, by name: the same functions as the IPC handlers.
   *
   * @param verb One of set, reset, save, mode, theme, pin, exclude, include, test.
   * @param spec Its argument.
   * @returns The command's reply.
   */
  function command(verb: string, spec: string): string {
    switch (verb) {
    case "set": return root.cmdSet(spec)
    case "reset": return root.cmdReset(spec)
    case "save": return root.cmdSave()
    case "mode": return root.cmdMode(spec)
    case "theme": return root.cmdTheme(spec)
    case "pin": return root.cmdPin(spec)
    case "exclude": return root.cmdExclude("exclude", spec)
    case "include": return root.cmdExclude("include", spec)
    case "test": return root.cmdTest()
    case "calendars": return root.cmdCalendars()
    }
    return "unknown command " + Logic.quoted(verb)
  }

  IpcHandler {
    target: "ominous"

    /** IPC: a synthetic meeting 60 s out, no calendar needed; shows the next character without using it up. */
    function test(): string { return root.cmdTest() }

    /**
     * IPC: holds the card in one phase, to look at a theme: `preview "angry playful"`. Without a
     * mode the active one is used (and nothing is saved), and a long title is how to check that
     * text fits.
     *
     * @param spec "<phase> [mode] [title...]".
     */
    function preview(spec: string): string { return root.cmdPreview(spec) }

    /** IPC: every theme on disk, where it comes from, which mode uses it, and the pool with a strategy. */
    function themes(): string { return root.cmdThemes() }

    /** IPC: the playful character the next real card will show (with a strategy). */
    function next(): string { return root.cmdNext() }

    /**
     * IPC: pins a character for the next real card, e.g. `pin "boss"`; a repeat is allowed.
     *
     * @param spec A theme name.
     */
    function pin(spec: string): string { return root.cmdPin(spec) }

    /** IPC: the themes kept out of the pool, and the pool. */
    function excluded(): string { return root.cmdExclude("excluded", "") }

    /**
     * IPC: keeps a theme out of the pool, e.g. `exclude "boss"`; at least two stay in.
     *
     * @param spec A theme name.
     */
    function exclude(spec: string): string { return root.cmdExclude("exclude", spec) }

    /**
     * IPC: puts an excluded theme back in the pool, e.g. `include "boss"`.
     *
     * @param spec A theme name.
     */
    function include(spec: string): string { return root.cmdExclude("include", spec) }

    /** IPC: what moving to the latest defaults would change, and what stays because you chose it. Changes nothing. */
    function defaults(): string { return root.cmdDefaults("defaults", "") }

    /**
     * IPC: moves to a set of defaults: `adopt "latest"` or `adopt "1"`. Choices made in
     * ominous.json, with the switch, the panel or `theme` are never changed.
     *
     * @param spec "latest" or an epoch number.
     */
    function adopt(spec: string): string { return root.cmdDefaults("adopt", spec) }

    /**
     * IPC: chooses a theme, e.g. `theme "shiba"`, `theme "marine professional"`,
     * `theme "reset [mode]"`. Saved to themes.json, never to ominous.json; applies from the
     * next alert.
     *
     * @param spec "<name> [mode]" or "reset [mode]".
     */
    function theme(spec: string): string { return root.cmdTheme(spec) }

    /**
     * IPC: saves one setting as the bar panel does, e.g. `set "leadSeconds 90"`, `set "dim theme"`.
     * Saved to overrides.json, never to ominous.json; applies from the next alert.
     *
     * @param spec "<key> <value>".
     */
    function set(spec: string): string { return root.cmdSet(spec) }

    /**
     * IPC: drops a setting saved from the panel, e.g. `reset "leadSeconds"`; `reset "all"` drops
     * every one, the saved mode and the saved characters.
     *
     * @param spec The key, or "all".
     */
    function reset(spec: string): string { return root.cmdReset(spec) }

    /**
     * IPC: the mode for the next alerts, e.g. `mode "professional"`, saved as the card's switch saves it.
     *
     * @param spec "professional" or "playful".
     */
    function mode(spec: string): string { return root.cmdMode(spec) }

    /**
     * IPC: holds real alerts for a while, for development captures: `hold 30` (whole seconds, at
     * most 60); `hold 0` ends it. It ends by itself; `test` and `preview` still work.
     *
     * @param spec The seconds.
     */
    function hold(spec: string): string { return root.cmdHold(spec) }

    /**
     * IPC: shows the bar panel with synthetic data for a while, to capture it: `demo "more 20"`
     * (a scene: basic, more, strategy or changed; whole seconds, at most 60); `demo 0` ends it.
     * It ends by itself; meanwhile the commands that change something are refused.
     *
     * @param spec "<scene> <seconds>" or "0".
     */
    function demo(spec: string): string { return root.cmdDemo(spec) }

    /**
     * IPC: the complete config as text for ominous.json: your values, the defaults for the rest,
     * each key under a one-line comment, and at the top the unknown keys and refused values of
     * your file and the keys set from the panel. Prints only; `save` writes the file.
     */
    function config(): string { return root.cmdConfig() }

    /**
     * IPC: moves the panel's settings, the saved mode and the saved characters into ominous.json,
     * keeping the file as it was in ominous.json.bak.
     */
    function save(): string { return root.cmdSave() }

    /** IPC: the terminal commands, one line each. */
    function help(): string { return Logic.HELP_TEXT }

    /** IPC: reads OmaCal's calendar list again, for the bar panel's Calendars menu. */
    function calendars(): string { return root.cmdCalendars() }


    /** IPC: the config in use and where each key comes from, counts and times, and the last error; never titles. */
    function status(): string { return JSON.stringify(root.statusObject()) }
  }
}

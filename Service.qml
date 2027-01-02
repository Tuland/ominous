pragma ComponentBehavior: Bound
import Quickshell
import Quickshell.Io
import QtQuick
import Qt.labs.folderlistmodel
import "components"
import "logic/index.mjs" as Logic
import "view/index.mjs" as View

/**
 * The background service: polls the meetings and summons the Alert overlay when one enters its
 * alert window. No calendar access of its own: OmaCal has already synced everything into its
 * database, and `omacal agenda --json` reads it; without OmaCal, the user's calendar file is
 * read (Logic.CALENDAR_FILE_PATH).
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

  // The characters' lines, and the words of the made-up meetings of `test` and `preview`.
  readonly property Texts texts: Texts { allowAi: root.effectiveConfig.allowAiTranslations }

  readonly property string pluginId: (root.manifest && root.manifest.id) || "io.github.tuland.ominous"
  readonly property string configPath: Quickshell.env("HOME") + "/" + Logic.CONFIG_PATH
  readonly property string calendarFilePath: Quickshell.env("HOME") + "/" + Logic.CALENDAR_FILE_PATH

  readonly property string userThemesDir: Quickshell.env("HOME") + "/.config/omarchy/ominous/themes"
  readonly property string shippedThemesDir: decodeURIComponent(Qt.resolvedUrl("themes").toString().replace(/^file:\/\//, ""))
  // state.json holds the mode: the overlay writes it when the card's switch is toggled, this
  // service when the panel or `mode` sets it. Both write the same shape, whole.
  readonly property string stateDir: Quickshell.env("HOME") + "/" + Logic.STATE_DIR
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
  // The texts of the saves of service.json not yet done or failed, oldest first: a read of one
  // of them is skipped (Logic.isOwnEcho), and a failed read meanwhile is the save's swap.
  property var servicePending: []
  readonly property var serviceState: Logic.parseServiceState(root.serviceText)
  // Until known, the old defaults: the safe side for an existing user.
  readonly property int epoch: root.serviceState.epoch === null ? 1 : root.serviceState.epoch
  property bool epochKnown: false
  // Each file has loaded or failed at least once.
  property bool configLoaded: false
  property bool stateLoaded: false
  property bool themesLoaded: false
  property bool serviceLoaded: false
  // Nothing alerts before every file has been read with the right epoch, and no command that
  // waits for it (Logic.COMMANDS: `ready`) acts: hold and demo act only on memory and do not wait.
  readonly property bool ready: root.epochKnown && root.configLoaded && root.stateLoaded && root.themesLoaded
                                && root.serviceLoaded && root.overridesLoaded && userThemeFiles.status === FolderListModel.Ready
                                && shippedThemeFiles.status === FolderListModel.Ready

  property string configText: ""
  // While the save or `reset "all"` clears the saved files, their writes block (clearSaved).
  property bool clearing: false
  property var clearFailures: []
  property bool saveReadMissing: false
  property bool saveReadFailed: false
  property var config: Logic.normalizeConfig(null, 1)
  // What the last read of ominous.json found wrong: keys Ominous does not use, values it refused,
  // or why the file could not be read. Shown by `status` and in the log, never on the card.
  property var unknownKeys: []
  // The keys ominous.json sets (Logic.parseConfig), for `defaults`.
  property var configSetKeys: []
  property var ignoredValues: []
  property string configError: ""
  property string stateText: ""
  // The mode's saves still on their way, as servicePending. The overlay writes the same file.
  property var statePending: []
  // The mode the switch saved, or "": parsed once per change of the file.
  readonly property string savedMode: Logic.savedMode(root.stateText)
  readonly property string mode: Logic.resolveMode(root.stateText, root.config)

  // overrides.json (written only here): the settings saved from the bar panel or `set`, each over
  // ominous.json's. Its saves still on their way, as servicePending.
  property string overridesText: ""
  property var overridesPending: []
  property bool overridesLoaded: false
  readonly property var overrides: Logic.parseOverrides(root.overridesText)
  // What alerts use: ominous.json (`config`, the file layer) with the panel's values over it.
  readonly property var effectiveConfig: Logic.withOverrides(root.config, root.overrides.values)
  // The `theme` command's choice (themes.json, written only here) over ominous.json's.
  property string themesStateText: ""
  // Its saves still on their way, as servicePending.
  property var themesPending: []
  // The `theme` command's choice per mode: parsed once per change of the file.
  readonly property var savedThemes: Logic.parseThemeOverrides(root.themesStateText)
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
  // The last calendar-list read (Logic.parseCalendars): its error is logged on change.
  property var calendarsRead: ({ error: "" })
  // OmaCal's calendars for the panel (Logic.parseCalendars): cleaned names, never read by an alert.
  // The calendar file's own come from the file (Logic.calendarFileCalendars).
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
  // The language asked for the demo, "" for Omarchy's.
  property string demoLanguage: ""
  property real demoStartMs: 0
  property real demoUntilMs: 0
  property var demoPanel: null
  // The last agenda read (Logic.readAgenda): its error is logged on change and shown by status.
  property var omacalRead: ({ error: "" })
  // The source of the events in use (Logic.chooseSource), "" for none, and whether they are all
  // the source holds (Logic.icsWindow): an open card is not followed on a part of them.
  property string agendaSource: ""
  property bool agendaComplete: true
  // The calendar file as last read (Logic.readCalendarFile), and how many of its events the last
  // window left unread.
  property var calendarFile: Logic.NO_CALENDAR_FILE
  property int calendarFileUnread: 0
  property real lastFetchMs: 0

  // The last line written to the shell's log, and when (ISO time, "" before the first): `status`
  // shows them, as Omarchy's own services do.
  property string lastEvent: ""
  property string lastEventAt: ""

  /**
   * Writes a line from a Logic builder to the shell's log, prefixed with "ominous:", at its
   * level; an empty line, or the same line as the last one, writes nothing.
   *
   * @param e A Logic.LogEvent.
   */
  function event(e: var): void {
    if (!e || e.line === "" || e.line === root.lastEvent) return
    root.lastEvent = e.line
    root.lastEventAt = new Date().toISOString()
    if (e.warn) console.warn("ominous: " + e.line)
    else console.log("ominous: " + e.line)
  }

  /**
   * Applies ominous.json's text; broken JSON keeps the defaults. Logs one line when the file has
   * unknown keys, refused values or cannot be read, and keeps them for `status`.
   *
   * @param text The file's content.
   */
  function loadConfig(text: string): void {
    root.configText = text
    var r = Logic.parseConfig(text, root.epoch)
    root.event(Logic.configErrorLine(r.error))
    root.event(Logic.unknownKeysLine(r.unknownKeys))
    root.event(Logic.ignoredValuesLine("ominous.json", r.ignoredKeys))
    root.config = r.config
    root.configSetKeys = r.setKeys
    root.unknownKeys = r.unknownKeys
    root.ignoredValues = r.ignored
    root.configError = r.error
  }

  // The epoch decides the defaults of the keys ominous.json leaves out: read it again.
  onEpochChanged: if (root.configLoaded) root.loadConfig(root.configText)

  onOverridesChanged: root.event(Logic.ignoredValuesLine("overrides.json", root.overrides.ignoredKeys))

  /**
   * Saves overrides.json: memory first (it takes effect now), then the file.
   *
   * @param values The values (Logic.parseOverrides's shape).
   */
  function saveOverrides(values: var): void {
    const text = Logic.overridesText(values)
    if (text === root.overridesText) return
    root.overridesText = text
    root.overridesPending = root.overridesPending.concat([text])
    overridesWriter.write(text)
  }

  /**
   * Saves the mode to state.json as the card's switch does: memory first, then the file.
   *
   * @param mode "professional" or "playful".
   */
  function saveMode(mode: string): void { root.saveStateText(Logic.modeStateText(mode)) }

  /**
   * Saves state.json's text: memory first, then the file, guarded against a late read.
   *
   * @param text The new text.
   */
  function saveStateText(text: string): void {
    root.stateText = text
    root.statePending = root.statePending.concat([text])
    stateWriter.write(text)
  }

  /**
   * Saves themes.json's text: memory first (it takes effect now), then the file.
   *
   * @param text The new text.
   */
  function saveThemesText(text: string): void {
    root.themesStateText = text
    root.themesPending = root.themesPending.concat([text])
    themesWriter.write(text)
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
    if (root.savedMode !== "") root.saveStateText("{}\n")
    if (Object.keys(root.savedThemes).length > 0) root.saveThemesText("{}\n")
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
   * Writes a file at once, and answers by reading it: a writer may miss its own failure.
   *
   * @param path The file; a link is followed.
   * @param text The new text, not empty.
   * @returns Whether the file now holds it.
   */
  function writeNow(path: string, text: string): bool {
    saveWriter.file = path
    saveWriter.write(text)
    return root.readNow(path).text === text
  }

  /**
   * Puts a text in ominous.json for the save, and into the service at once. A watcher read
   * that started before the write is read again (configGate).
   *
   * @param text The new text.
   * @returns Whether the file now holds it.
   */
  function putConfig(text: string): bool {
    if (!root.writeNow(root.configPath, text)) return false
    root.loadConfig(text)
    return true
  }

  /**
   * `save`: moves the panel's values, the saved mode and the saved themes into ominous.json,
   * keeping the file as it was in ominous.json.bak (an empty file has nothing to keep), and clears
   * them only once the file reads back with the same settings.
   *
   * @returns The outcome (Logic.OUTCOMES): what was saved, or why nothing was.
   */
  function cmdSave(): var {
    const no = root.guard("save"); if (no !== "") return { kind: no }
    const plan = root.savePlan()
    if (plan.refusal) return plan.refusal
    if (plan.doc.changed.length === 0) return { kind: "nothing", failed: root.clearSaved() }
    const failure = root.saveWrite(plan.now, plan.doc) || root.saveReadBack(plan.now, plan.inUse)
    if (failure) return failure
    return { kind: "saved", keys: plan.doc.changed, backup: plan.now.text !== "", failed: root.clearSaved() }
  }

  /**
   * The first step of `save`: ominous.json read now, unchanged since Ominous read it, small and
   * valid enough to save into, and the document to write.
   *
   * @returns The refusal (an outcome, null when none), the file read now, the settings in use and
   *   the document.
   */
  function savePlan(): var {
    const now = root.readNow(root.configPath)
    const refused = (outcome) => ({ refusal: outcome, now: now, inUse: null, doc: null })
    if (!now.ok) return refused({ kind: "unreadable" })
    if (now.text !== root.configText) return refused({ kind: "changed" })
    // Too big to parse on the shell's thread: refused before parsing.
    const big = Logic.sizeRefusal(now.text.length)
    if (big) return refused(big)
    const parsed = Logic.parseConfig(now.text, root.epoch)
    const refusal = Logic.saveRefusal(parsed, now.text.length)
    if (refusal) return refused(refusal)
    const inUse = Logic.inUseConfig(parsed.config, root.overrides.values, root.stateText, root.themesStateText)
    return { refusal: null, now: now, inUse: inUse, doc: Logic.saveDocument(now.text, parsed.config, inUse) }
  }

  /**
   * The second step of `save`: the old text to ominous.json.bak, when there is one, then the new file
   * in its place. A backup that does not hold the old text stops the save there.
   *
   * @param now The file as read by savePlan.
   * @param doc The document to write (Logic.saveDocument).
   * @returns The outcome when nothing was saved, or null.
   */
  function saveWrite(now: var, doc: var): var {
    if (now.text !== "" && !root.writeNow(root.configPath + ".bak", now.text)) return { kind: "not-written", file: "ominous.json.bak" }
    // An atomic write that fails leaves the old file in place.
    if (!root.putConfig(Logic.savedConfigText(doc.object))) return { kind: "not-written", file: "ominous.json" }
    return null
  }

  /**
   * The last step of `save`: the file read back must give the settings in use; otherwise the old
   * text is put back, or `{}` when there was none.
   *
   * @param now The file as read by savePlan.
   * @param inUse The settings in use (Logic.inUseConfig).
   * @returns The outcome when nothing was saved, or null when the file read back is loaded.
   */
  function saveReadBack(now: var, inUse: var): var {
    const back = root.readNow(root.configPath)
    const backParsed = Logic.parseConfig(back.text, root.epoch)
    // A file gone, broken or with ignored values does not count as read back.
    const readable = back.exists && Logic.saveRefusal(backParsed, back.text.length) === null
    const diff = readable ? Logic.settingsDiff(Logic.inUseConfig(backParsed.config, {}, "", ""), inUse) : []
    if (readable && diff.length === 0) {
      root.loadConfig(back.text)
      return null
    }
    const restored = root.putConfig(now.text !== "" ? now.text : "{}\n")
    return { kind: restored ? "restored" : "not-restored", keys: diff }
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
    root.servicePending = root.servicePending.concat([text])
    serviceWriter.write(text)
  }

  /**
   * Makes the epoch known once serviceWriter's callback has ended: `ready` then saves service.json
   * again, and FileView loses the signal of a save started inside its own callback.
   */
  function endEpochWait(): void { Qt.callLater(function() { if (root) root.epochKnown = true }) }

  /**
   * Applies service.json as read. A file without a valid epoch gets one now (Logic.initialEpoch):
   * the latest only once it is saved, epoch 1 otherwise.
   *
   * @param text The file's content, "" when it is missing.
   */
  function applyServiceText(text: string): void {
    root.serviceText = text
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
    return { state: root.serviceState, setKeys: root.configSetKeys, savedMode: root.savedMode !== "",
             savedThemes: root.savedThemes, panelKeys: Object.keys(root.overrides.values) }
  }

  /** The playful character a card summoned now carries: the next one, or the fixed theme. */
  function playfulName(): string { return root.strategy !== "" ? root.nextName : root.themeNames.playful }

  /** Whether a card can open now: ready, and the playful theme's file loaded (tick() waits the same way). */
  function cardReady(): bool { return root.ready && !playfulTheme.picked.pending }

  /**
   * The meeting with what every alert carries besides it: timing, dimming and the look. Both
   * themes travel with it so the card's switch can flip modes without a round trip to this
   * service.
   *
   * @param p The meeting part of a payload; left as it is.
   * @param playful The playful theme to send instead of the slot's (the card on screen's), or null.
   * @param timing The timing and veil to keep (the card on screen's, Logic.cardTiming), or null.
   * @returns A new object.
   */
  function withLook(p: var, playful: var, timing: var): var {
    var look = Logic.followLook(Logic.look(root.effectiveConfig, root.mode, { professional: professionalTheme.theme, playful: playful || playfulTheme.theme }), timing)
    return Object.assign({}, p, look)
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
      root.event(Logic.summonUnavailableLine())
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
    root.endDemoIfDue()
    if (!root.ready) return
    root.logNewRefusals()
    if (!root.alertsHeld()) root.alertDue()
  }

  /**
   * Whether a hold or a closing card holds new alerts now: a closing card's note stays readable,
   * so new alerts wait for its countdown.
   *
   * @returns true while alerts wait.
   */
  function alertsHeld(): bool {
    return !root.holdOver() || Logic.holdsAlerts(root.closingUntilMs, root.overlayOpen(), Date.now())
  }

  /** Ends a demo whose time is up. */
  function endDemoIfDue(): void {
    if (root.demoScene !== "" && Logic.holdLeft(root.demoUntilMs, Date.now()) === 0) root.endDemo()
  }

  /** Logs, once each, the events the agenda refuses to alert for. */
  function logNewRefusals(): void {
    for (const r of Logic.newRefusals(root.events, Date.now(), root.effectiveConfig, root.refusalsLogged))
      root.event(Logic.refusalLine(r.eventId, r.reason))
  }

  /**
   * Whether no hold holds alerts now; a hold that has just ended is logged, cleared, and the
   * agenda card follows first.
   *
   * @returns true when alerts may go on.
   */
  function holdOver(): bool {
    if (Logic.holdsAlerts(root.holdUntilMs, null, Date.now())) return false
    if (root.holdUntilMs !== 0) {
      root.event(Logic.holdLine(root.holdUntilMs, 0, Date.now()))
      root.holdUntilMs = 0
      root.follow()
    }
    return true
  }

  /**
   * Alerts for the next due event, if any. The next character is picked for the event about to
   * alert; while its file loads the event is not claimed, so the next tick opens it with the
   * right character.
   */
  function alertDue(): void {
    root.refreshNext()
    if (playfulTheme.picked.pending) return
    var ev = Logic.claimDue(root.events, Date.now(), root.effectiveConfig, root.fired)
    if (!ev) return
    const character = root.playfulName()
    const shownCharacter = playfulTheme.shownName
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
    root.event(Logic.alertLine(ev.eventId, ok))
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
   * Every outcome but keep gets one journal line (Logic.followLogLine).
   */
  function follow(): void {
    const now = Date.now()
    const agenda = { source: root.agendaSource, complete: root.agendaComplete }
    const r = Logic.followShown(root.shown, root.overlayOpen(), root.events, agenda, now,
                                Logic.holdsAlerts(root.holdUntilMs, null, now))
    if (r.action === Logic.FOLLOW_ACTION.keep) return
    const id = root.shown ? root.shown.eventId : null
    const ok = r.action === Logic.FOLLOW_ACTION.update && root.summon(root.withLook(r.payload, root.shownPlayful, root.shownTiming))
    root.event(Logic.followLogLine(id, r.action, ok, r.action === Logic.FOLLOW_ACTION.update ? r.payload : null, now))
    if (ok) {
      root.shown = r.next
      return
    }
    if (r.action !== Logic.FOLLOW_ACTION.forget && root.shell && typeof root.shell.hide === "function") root.shell.hide(root.pluginId)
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
   * A FileView does not start a read inside its own callback: `reload` does nothing there, no signal
   * follows, and the gate would stay `reading`, deaf to every later change. So a stale read starts
   * again a turn later, and the view only reads: writes go through a separate FileWriter.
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
     * Ends a read, from the view's own callback: false when it was stale, and a new one starts a turn later.
     *
     * @returns Whether the result may be applied.
     */
    function done(): bool {
      reading = stale
      if (!stale) return true
      stale = false
      Qt.callLater(function() { if (root) view.reload() })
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
        root.configError = Logic.CONFIG_UNREADABLE
        root.event(Logic.configErrorLine(root.configError))
      }
    }
  }

  // The save's own reads and writes of ominous.json and its backup, all blocking (readNow, writeNow).
  FileView {
    id: saveFile
    blockAllReads: true
    printErrors: false
    onLoadFailed: function(error) {
      if (!root) return
      if (error === FileViewError.FileNotFound) root.saveReadMissing = true
      else root.saveReadFailed = true
    }
  }
  FileWriter { id: saveWriter; blockWrites: true }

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
      root.event(Logic.dirCheckFailedLine(root.stateDir))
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
      root.event(Logic.mkdirNotStartedLine(root.stateDir))
      root.dirsReady = true
    }
    // Set on failure too: the files then report themselves missing, and the service still runs.
    // Every onExited, onLoaded, onLoadFailed, onSaved and onSaveFailed starts with `if (!root) return`: the
    // shell rebuilds plugins on a reload, and an instance destroyed mid-read still gets its callback.
    onExited: function(exitCode) {
      if (!root) return
      if (exitCode !== 0) root.event(Logic.mkdirFailedLine(root.stateDir, root.userThemesDir))
      root.mkdirOk = exitCode === 0
      root.dirsReady = true
    }
  }

  // Each state file below: a watched view that only reads, through its gate, and a FileWriter
  // (ReadGate). A read is skipped only as a late echo of a save still on its way
  // (Logic.isOwnEcho); a failed read meanwhile is the save's swap, not a deleted file.

  ReadGate { id: stateGate; view: stateFile }

  // Another writer (the overlay) is applied at once.
  FileView {
    id: stateFile
    path: root.dirsReady ? root.stateDir + "/state.json" : ""
    watchChanges: true
    printErrors: false
    onFileChanged: stateGate.read()
    onLoaded: {
      if (!root) return
      if (!stateGate.done()) return
      const t = text()
      root.stateLoaded = true
      root.event(Logic.stateFileLine("state.json", t, root.stateText, root.statePending))
      if (Logic.isOwnEcho(t, root.stateText, root.statePending)) return
      root.stateText = t
    }
    onLoadFailed: {
      if (!root) return
      if (!stateGate.done()) return
      root.stateLoaded = true
      if (root.statePending.length > 0) return
      root.stateText = ""
    }
  }

  FileWriter {
    id: stateWriter
    file: stateFile.path
    blockWrites: root.clearing
    onSaved: {
      if (!root) return
      root.statePending = root.statePending.slice(1)
    }
    onSaveFailed: {
      if (!root) return
      root.statePending = root.statePending.slice(1)
      root.event(Logic.saveFailedLine("state.json", root.stateDir))
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["state.json"])
    }
  }

  ReadGate { id: overridesGate; view: overridesFile }

  // A missing file is the normal case: no panel values.
  FileView {
    id: overridesFile
    path: root.dirsReady ? root.stateDir + "/overrides.json" : ""
    watchChanges: true
    printErrors: false
    onFileChanged: overridesGate.read()
    onLoaded: {
      if (!root) return
      if (!overridesGate.done()) return
      const t = text()
      root.overridesLoaded = true
      root.event(Logic.stateFileLine("overrides.json", t, root.overridesText, root.overridesPending))
      if (Logic.isOwnEcho(t, root.overridesText, root.overridesPending)) return
      root.overridesText = t
    }
    onLoadFailed: {
      if (!root) return
      if (!overridesGate.done()) return
      root.overridesLoaded = true
      if (root.overridesPending.length > 0) return
      root.overridesText = ""
    }
  }

  FileWriter {
    id: overridesWriter
    file: overridesFile.path
    blockWrites: root.clearing
    onSaved: {
      if (!root) return
      root.overridesPending = root.overridesPending.slice(1)
    }
    // The value stays in memory for this run; only the file is behind.
    onSaveFailed: {
      if (!root) return
      root.overridesPending = root.overridesPending.slice(1)
      root.event(Logic.saveFailedLine("overrides.json", root.stateDir))
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["overrides.json"])
    }
  }

  ReadGate { id: themesGate; view: themesFile }

  FileView {
    id: themesFile
    path: root.dirsReady ? root.stateDir + "/themes.json" : ""
    watchChanges: true
    printErrors: false
    onFileChanged: themesGate.read()
    onLoaded: {
      if (!root) return
      if (!themesGate.done()) return
      const t = text()
      root.themesLoaded = true
      root.event(Logic.stateFileLine("themes.json", t, root.themesStateText, root.themesPending))
      if (Logic.isOwnEcho(t, root.themesStateText, root.themesPending)) return
      root.themesStateText = t
    }
    onLoadFailed: {
      if (!root) return
      if (!themesGate.done()) return
      root.themesLoaded = true
      if (root.themesPending.length > 0) return
      root.themesStateText = ""
    }
  }

  FileWriter {
    id: themesWriter
    file: themesFile.path
    blockWrites: root.clearing
    onSaved: {
      if (!root) return
      root.themesPending = root.themesPending.slice(1)
    }
    onSaveFailed: {
      if (!root) return
      root.themesPending = root.themesPending.slice(1)
      root.event(Logic.saveFailedLine("themes.json", root.stateDir))
      if (root.clearing) root.clearFailures = root.clearFailures.concat(["themes.json"])
    }
  }

  ReadGate { id: serviceGate; view: serviceFile }

  FileView {
    id: serviceFile
    path: root.dirsReady ? root.stateDir + "/service.json" : ""
    watchChanges: true
    printErrors: false
    onFileChanged: serviceGate.read()
    onLoaded: {
      if (!root) return
      if (!serviceGate.done()) return
      const t = text()
      root.serviceLoaded = true
      root.event(Logic.stateFileLine("service.json", t, root.serviceText, root.servicePending))
      if (Logic.isOwnEcho(t, root.serviceText, root.servicePending)) return
      root.applyServiceText(t)
    }
    onLoadFailed: {
      if (!root) return
      if (!serviceGate.done()) return
      if (root.servicePending.length > 0) return
      root.applyServiceText("")
    }
  }

  // Not blocked while clearing: clearSaved never writes service.json.
  FileWriter {
    id: serviceWriter
    file: serviceFile.path
    onSaved: {
      if (!root) return
      root.servicePending = root.servicePending.slice(1)
      root.endEpochWait()
    }
    // A new install whose first save fails keeps the old defaults for this run (epoch 1).
    onSaveFailed: {
      if (!root) return
      root.servicePending = root.servicePending.slice(1)
      root.event(Logic.saveFailedLine("service.json", root.stateDir))
      if (!root.epochKnown) {
        root.serviceText = ""
        root.endEpochWait()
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

  // The card's texts, one file per language, for the languages `preview` and `demo` take.
  FolderListModel {
    id: languageFiles
    folder: Qt.resolvedUrl("i18n/card")
    nameFilters: ["*.json"]
    showDirs: false
  }

  /** The languages there are texts for (Logic.languageCodes). */
  function languages(): var { return Logic.languageCodes(root.fileNames(languageFiles)) }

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
    return Logic.characterChoices(root.themeCatalog(), professional, emoji)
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
      path: (emojiFile.modelData.folder === "user" ? root.userThemesDir : root.shippedThemesDir)
            + "/" + emojiFile.modelData.name + ".json"
      onEmojiChanged: root.setEmoji(emojiFile.modelData.name, emojiFile.emoji)
    }
  }

  ThemeSlot {
    id: professionalTheme
    mode: Logic.MODE.professional
    name: root.themeNames.professional
    userDir: root.dirsReady ? root.userThemesDir : ""
    shippedDir: root.shippedThemesDir
    texts: root.texts
    captions: root.effectiveConfig.captions
  }

  ThemeSlot {
    id: playfulTheme
    mode: Logic.MODE.playful
    // Empty until ready, so a strategy name is never looked up as a file.
    name: root.ready ? root.playfulName() : ""
    userDir: root.dirsReady ? root.userThemesDir : ""
    shippedDir: root.shippedThemesDir
    texts: root.texts
    captions: root.effectiveConfig.captions
  }

  onThemeErrorChanged: root.event(Logic.themeErrorLine(root.themeError))

  Process {
    id: agenda
    // OmaCal runs bounded in memory and time, and at most 1 MiB and one byte of its output reaches the shell (Logic.AGENDA_COMMAND).
    command: Logic.AGENDA_COMMAND
    stdout: StdioCollector { id: agendaOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      const r = Logic.readAgenda(root.events, agendaOut.text, exitCode)
      root.event(Logic.errorChangeLine(Logic.OMACAL_SOURCE.name, root.omacalRead, r))
      root.omacalRead = r
      // Only with no `omacal` command is the calendar file read.
      if (r.error === "notFound") {
        if (!calendarFileProc.running) calendarFileProc.running = true
      } else if (r.error === "") {
        root.lastFetchMs = Date.now()
        root.useAgenda(Logic.chooseSource(root.agendaSource, r.error, root.calendarFile.present), r.events, true)
      }
    }
  }

  Process {
    id: calendarFileProc
    // The file is read bounded in memory, time and bytes, and only when it changed (Logic.calendarFileCommand).
    command: Logic.calendarFileCommand(root.calendarFilePath, root.calendarFile.stamp)
    stdout: StdioCollector { id: calendarFileOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      // OmaCal may have come back while the file was read.
      if (root.omacalRead.error !== "notFound") return
      const now = Date.now()
      const file = Logic.readCalendarFile(root.calendarFile, calendarFileOut.text, exitCode, now)
      root.event(Logic.errorChangeLine(Logic.CALENDAR_FILE_SOURCE.name, root.calendarFile, file))
      root.calendarFile = file
      const r = Logic.afterCalendarFile(root.agendaSource, root.events, file, now)
      root.calendarFileUnread = r.unread
      if (r.source === Logic.CALENDAR_FILE_SOURCE.name && file.error === "") root.lastFetchMs = now
      root.useAgenda(r.source, r.events, r.complete)
    }
  }

  /**
   * Takes the meetings of a read as the ones in use, then follows the open card and checks the
   * alert window. Back on OmaCal, the calendar file is forgotten and OmaCal's calendars are
   * read again.
   *
   * @param source Where they come from (Logic.chooseSource), "" for none.
   * @param events The meetings.
   * @param complete Whether they are all the source holds.
   */
  function useAgenda(source: string, events: var, complete: bool): void {
    const before = root.agendaSource
    root.event(Logic.sourceChangeLine(before, source))
    if (source === Logic.OMACAL_SOURCE.name && before === Logic.CALENDAR_FILE_SOURCE.name) {
      root.calendarFile = Logic.NO_CALENDAR_FILE
      root.calendarFileUnread = 0
      root.calendarList = []
      if (!calendarsProc.running) calendarsProc.running = true
    }
    root.agendaSource = source
    root.agendaComplete = complete
    root.events = events
    root.follow()
    root.tick()
  }

  // OmaCal's calendars, for the panel's Calendars menu: read at start and when the panel asks.
  Process {
    id: calendarsProc
    command: Logic.CALENDARS_COMMAND
    running: true
    stdout: StdioCollector { id: calendarsOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      const r = Logic.parseCalendars(calendarsOut.text, exitCode)
      root.event(Logic.errorChangeLine("calendars", root.calendarsRead, r))
      root.calendarsRead = r
      // A command that failed keeps the list the panel had.
      if (r.list !== null) root.calendarList = r.list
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
  // Each returns its outcome, a `kind` of Logic.OUTCOMES or Logic.COMMAND_REFUSALS with its values
  // (or a result with an `action`); View.replyText words it.

  /** `test`: a synthetic meeting 60 s out, no calendar needed; shows the next character without using it up. */
  function cmdTest(): var {
    const no = root.guard("test"); if (no !== "") return { kind: no }
    return root.summonSynthetic(root.withLook(Logic.testPayload(Date.now(), View.testMeeting(root.texts)), null, null))
  }

  /**
   * Opens a card for a synthetic meeting (`test`, `preview`): no agenda card to follow, and the
   * next character shown without using it up.
   *
   * @param p The full payload.
   */
  function summonSynthetic(p: var): var {
    const ok = root.summon(p)
    if (ok) {
      root.shown = null
      root.cardCharacter = playfulTheme.shownName
    }
    return { kind: ok ? "ok" : "failed" }
  }

  /**
   * `preview`: holds the card in one phase (Logic.previewPayload).
   *
   * @param spec "<phase> [mode] [lang=<code>] [title...]".
   */
  function cmdPreview(spec: string): var {
    const no = root.guard("preview"); if (no !== "") return { kind: no }
    const asked = Logic.previewCommand(spec, root.languages())
    if (asked.kind !== undefined) return asked
    return root.summonSynthetic(root.previewPayload(asked))
  }

  /**
   * The full payload of a preview. The words the service puts in it, the made-up meeting's and the
   * character's, are read with the language asked for set on `texts`, and only while this runs: no
   * other card is built meanwhile.
   *
   * @param asked What was asked (Logic.previewCommand).
   * @returns The payload.
   */
  function previewPayload(asked: var): var {
    root.texts.asked = asked.language
    try {
      const r = Logic.previewPayload(asked, Date.now(), View.previewMeeting(root.texts))
      return Object.assign(root.withLook(r.payload, null, null), r.overrides)
    } finally {
      root.texts.asked = ""
    }
  }

  /** `themes`: every theme on disk, where it comes from, which mode uses it, and the pool. */
  function cmdThemes(): var {
    const no = root.guard("themes"); if (no !== "") return { kind: no }
    return { kind: "list", catalog: root.themeCatalog(), effective: root.themeNames,
             rotation: { exclude: root.serviceState.exclude, next: root.nextName } }
  }

  /** `next`: the playful character the next real card will show (with a strategy). */
  function cmdNext(): var {
    const no = root.guard("next"); if (no !== "") return { kind: no }
    root.refreshNext()
    return Object.assign({ playful: root.themeNames.playful }, Logic.nextCommand("next", "", root.rotationContext()))
  }

  /**
   * `pin`: a character for the next real card; a repeat is allowed.
   *
   * @param spec A theme name.
   */
  function cmdPin(spec: string): var {
    const no = root.guard("pin"); if (no !== "") return { kind: no }
    root.refreshNext()
    const d = Logic.nextCommand("pin", spec, root.rotationContext())
    if (d.state) {
      root.saveService(d.state)
      root.refreshNext()
    }
    return Object.assign({ playful: root.themeNames.playful }, d)
  }

  /**
   * `excluded`, `exclude` and `include`: the themes kept out of the pool; at least two stay in.
   *
   * @param verb "excluded", "exclude" or "include".
   * @param spec A theme name, or "" for `excluded`.
   */
  function cmdExclude(verb: string, spec: string): var {
    const no = root.guard(verb); if (no !== "") return { kind: no }
    const d = Logic.excludeCommand(verb, spec, root.rotationContext())
    if (d.state) root.saveService(d.state)
    return d
  }

  /**
   * `defaults` and `adopt`: what newer defaults would change, and moving to an epoch.
   *
   * @param verb "defaults" or "adopt".
   * @param spec For "adopt": "latest" or an epoch number.
   */
  function cmdDefaults(verb: string, spec: string): var {
    const no = root.guard(verb); if (no !== "") return { kind: no }
    const d = Logic.defaultsCommand(verb, spec, root.defaultsContext())
    if (d.state) root.saveService(d.state)
    return d
  }

  /**
   * `theme`: a theme or strategy per mode, saved to themes.json; applies from the next alert.
   *
   * @param spec "<name> [mode]" or "reset [mode]".
   */
  function cmdTheme(spec: string): var {
    // Before the folders are ready the state file has no path, so a write would be lost, and
    // the theme folders may not be listed yet, so a theme would be "not found". A folder that
    // does not exist ends Ready too, so this never waits forever.
    const no = root.guard("theme"); if (no !== "") return { kind: no }
    var names = root.themeCatalog().map(function(t) { return t.name })
    var r = Logic.themeCommand(spec, root.savedThemes, names, root.mode)
    if (r.overrides) root.saveThemesText(JSON.stringify(r.overrides) + "\n")
    return r
  }

  /**
   * `set`: one setting saved from a terminal, as the panel saves it (Logic.setCommand).
   *
   * @param spec "<key> <value>".
   */
  function cmdSet(spec: string): var {
    const no = root.guard("set"); if (no !== "") return { kind: no }
    const r = Logic.setCommand(spec, root.overrides.values, root.config)
    if (r.values) root.saveOverrides(r.values)
    return r
  }

  /**
   * `reset`: drops a setting saved from the panel (Logic.resetCommand); `reset "all"` clears the
   * panel's values, the saved mode and the saved themes.
   *
   * @param spec The key, or "all".
   */
  function cmdReset(spec: string): var {
    const no = root.guard("reset"); if (no !== "") return { kind: no }
    const r = Logic.resetCommand(spec, root.overrides.values)
    if (r.all) return Object.assign({ failed: root.clearSaved() }, r)
    if (r.values) root.saveOverrides(r.values)
    return r
  }

  /**
   * `mode`: the mode for the next alerts, saved to state.json as the card's switch saves it.
   *
   * @param spec "professional" or "playful".
   */
  function cmdMode(spec: string): var {
    const no = root.guard("mode"); if (no !== "") return { kind: no }
    const r = Logic.modeCommand(spec)
    if (r.mode && (r.mode !== root.mode || root.savedMode !== r.mode)) root.saveMode(r.mode)
    return r
  }

  /**
   * `hold`: holds real alerts for a while, for development captures (Logic.holdCommand).
   *
   * @param spec The seconds.
   */
  function cmdHold(spec: string): var {
    const no = root.guard("hold"); if (no !== "") return { kind: no }
    const now = Date.now()
    const r = Logic.holdCommand(spec, now)
    if (r.untilMs === undefined) return r
    root.event(Logic.holdLine(root.holdUntilMs, r.untilMs, now))
    root.holdUntilMs = r.untilMs
    if (r.untilMs === 0) root.follow()
    return r
  }

  /**
   * `demo`: the bar panel with synthetic data and a scene's look for a while, for captures of
   * the panel (Logic.demoCommand); `demo 0` ends it. A new demo replaces the scene, the time and
   * the language.
   *
   * @param spec "<scene> <seconds> [lang=<code>]" or "0".
   * @returns What happens, or why the argument is refused.
   */
  function cmdDemo(spec: string): var {
    const no = root.guard("demo"); if (no !== "") return { kind: no }
    const r = Logic.demoCommand(spec, root.languages())
    if (r.scene === undefined) return r
    if (r.scene === "") {
      root.endDemo()
      return r
    }
    const now = Date.now()
    root.event(Logic.demoLine(root.demoScene, r.scene))
    // First: the panel reads the status again as soon as the start or the scene changes.
    root.demoLanguage = r.language
    root.demoStartMs = now
    root.demoUntilMs = now + r.seconds * 1000
    root.demoScene = r.scene
    return r
  }

  /** Ends the demo, if one runs: the bar widget that holds it closes its panel. */
  function endDemo(): void {
    root.event(Logic.demoLine(root.demoScene, ""))
    root.demoScene = ""
    root.demoLanguage = ""
    root.demoStartMs = 0
    root.demoUntilMs = 0
    root.demoPanel = null
  }

  /**
   * Why a command is refused now (Logic.commandRefusal): a demo runs and the command changes
   * something, or it waits for the service, or the card, and they are not ready.
   *
   * @param verb The command.
   * @returns A kind of Logic.COMMAND_REFUSALS, or "".
   */
  function guard(verb: string): string {
    return Logic.commandRefusal(verb, { demo: root.demoScene !== "", ready: root.ready, cardReady: root.cardReady() })
  }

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
  function cmdConfig(): var {
    const no = root.guard("config"); if (no !== "") return { kind: no }
    return { kind: "text", text: Logic.formatConfig(root.config, root.unknownKeys, root.ignoredValues, root.overrides.values) }
  }

  /**
   * `calendars`: reads OmaCal's calendar list again, for the panel's menu; status has it after.
   *
   * @returns What happens.
   */
  function cmdCalendars(): var {
    const no = root.guard("calendars"); if (no !== "") return { kind: no }
    if (!calendarsProc.running) calendarsProc.running = true
    return { kind: "reading" }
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
                                                demoSeconds: Logic.holdLeft(root.demoUntilMs, now), demoPanel: root.demoPanel,
                                                demoLanguage: root.demoLanguage })
    return Logic.statusJoin([
      Logic.statusRun({ ready: root.ready, lastEvent: root.lastEvent, lastEventAt: root.lastEventAt, holdSeconds: hold,
                        demoScene: "", demoSeconds: 0, demoPanel: null }),
      Logic.statusConfig({ config: root.effectiveConfig, file: root.config, overrides: root.overrides.values,
                           ignoredOverrides: root.overrides.ignored, setKeys: root.configSetKeys,
                           savedMode: root.savedMode !== "", savedThemes: root.savedThemes, unknownKeys: root.unknownKeys,
                           ignoredValues: root.ignoredValues, configError: root.configError }),
      Logic.statusCharacters({ mode: root.mode, themes: root.themeNames, themeError: root.themeError, epoch: root.epoch,
                               known: root.epochKnown, strategy: root.strategy, next: root.nextName,
                               excluded: root.serviceState.exclude, characters: root.characters,
                               cardCharacter: root.cardCharacter }),
      Logic.statusAgenda({ calendarList: root.calendarList, snapshot: Logic.statusSnapshot(root.events, root.effectiveConfig, now),
                           lastFetchMs: root.lastFetchMs, source: root.agendaSource, omacal: root.omacalRead,
                           calendarFile: { error: root.calendarFile.error, changedMs: root.calendarFile.changedMs,
                                           unreadEvents: root.calendarFileUnread,
                                           calendars: Logic.calendarFileCalendars(root.calendarFile) } })
    ])
  }

  /**
   * The commands the bar panel sends, by name: the same functions as the IPC handlers.
   *
   * @param verb A command Logic.COMMANDS marks `panel`; any other is refused.
   * @param spec Its argument.
   * @returns The command's outcome.
   */
  function command(verb: string, spec: string): var {
    const c = Logic.commandOf(verb)
    if (!c || !c.panel) return { kind: "unknown-command", verb: verb }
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
    return { kind: "unknown-command", verb: verb }
  }

  IpcHandler {
    target: "ominous"

    /** IPC: a synthetic meeting 60 s out, no calendar needed; shows the next character without using it up. */
    function test(): string { return View.replyText("test", root.cmdTest()) }

    /**
     * IPC: holds the card in one phase, to look at a theme: `preview "angry playful"`. Without a
     * mode the active one is used (and nothing is saved), and a long title is how to check that
     * text fits.
     *
     * @param spec "<phase> [mode] [title...]".
     */
    function preview(spec: string): string { return View.replyText("preview", root.cmdPreview(spec)) }

    /** IPC: every theme on disk, where it comes from, which mode uses it, and the pool with a strategy. */
    function themes(): string { return View.replyText("themes", root.cmdThemes()) }

    /** IPC: the playful character the next real card will show (with a strategy). */
    function next(): string { return View.replyText("next", root.cmdNext()) }

    /**
     * IPC: pins a character for the next real card, e.g. `pin "boss"`; a repeat is allowed.
     *
     * @param spec A theme name.
     */
    function pin(spec: string): string { return View.replyText("pin", root.cmdPin(spec)) }

    /** IPC: the themes kept out of the pool, and the pool. */
    function excluded(): string { return View.replyText("excluded", root.cmdExclude("excluded", "")) }

    /**
     * IPC: keeps a theme out of the pool, e.g. `exclude "boss"`; at least two stay in.
     *
     * @param spec A theme name.
     */
    function exclude(spec: string): string { return View.replyText("exclude", root.cmdExclude("exclude", spec)) }

    /**
     * IPC: puts an excluded theme back in the pool, e.g. `include "boss"`.
     *
     * @param spec A theme name.
     */
    function include(spec: string): string { return View.replyText("include", root.cmdExclude("include", spec)) }

    /** IPC: what moving to the latest defaults would change, and what stays because you chose it. Changes nothing. */
    function defaults(): string { return View.replyText("defaults", root.cmdDefaults("defaults", "")) }

    /**
     * IPC: moves to a set of defaults: `adopt "latest"` or `adopt "1"`. Choices made in
     * ominous.json, with the switch, the panel or `theme` are never changed.
     *
     * @param spec "latest" or an epoch number.
     */
    function adopt(spec: string): string { return View.replyText("adopt", root.cmdDefaults("adopt", spec)) }

    /**
     * IPC: chooses a theme, e.g. `theme "shiba"`, `theme "marine professional"`,
     * `theme "reset [mode]"`. Saved to themes.json, never to ominous.json; applies from the
     * next alert.
     *
     * @param spec "<name> [mode]" or "reset [mode]".
     */
    function theme(spec: string): string { return View.replyText("theme", root.cmdTheme(spec)) }

    /**
     * IPC: saves one setting as the bar panel does, e.g. `set "leadSeconds 90"`, `set "dim theme"`.
     * Saved to overrides.json, never to ominous.json; applies from the next alert.
     *
     * @param spec "<key> <value>".
     */
    function set(spec: string): string { return View.replyText("set", root.cmdSet(spec)) }

    /**
     * IPC: drops a setting saved from the panel, e.g. `reset "leadSeconds"`; `reset "all"` drops
     * every one, the saved mode and the saved characters.
     *
     * @param spec The key, or "all".
     */
    function reset(spec: string): string { return View.replyText("reset", root.cmdReset(spec)) }

    /**
     * IPC: the mode for the next alerts, e.g. `mode "professional"`, saved as the card's switch saves it.
     *
     * @param spec "professional" or "playful".
     */
    function mode(spec: string): string { return View.replyText("mode", root.cmdMode(spec)) }

    /**
     * IPC: holds real alerts for a while, for development captures: `hold 30` (whole seconds, at
     * most 60); `hold 0` ends it. It ends by itself; `test` and `preview` still work.
     *
     * @param spec The seconds.
     */
    function hold(spec: string): string { return View.replyText("hold", root.cmdHold(spec)) }

    /**
     * IPC: shows the bar panel with synthetic data for a while, to capture it: `demo "more 20"`
     * (a scene: basic, more, strategy or changed; whole seconds, at most 60); `demo 0` ends it.
     * It ends by itself; meanwhile the commands that change something are refused.
     *
     * @param spec "<scene> <seconds>" or "0".
     */
    function demo(spec: string): string { return View.replyText("demo", root.cmdDemo(spec)) }

    /**
     * IPC: the complete config as text for ominous.json: your values, the defaults for the rest,
     * each key under a one-line comment, and at the top the unknown keys and refused values of
     * your file and the keys set from the panel. Prints only; `save` writes the file.
     */
    function config(): string { return View.replyText("config", root.cmdConfig()) }

    /**
     * IPC: moves the panel's settings, the saved mode and the saved characters into ominous.json,
     * keeping the file as it was in ominous.json.bak.
     */
    function save(): string { return View.replyText("save", root.cmdSave()) }

    /** IPC: the terminal commands, one line each. */
    function help(): string { return View.replyText("help", { kind: "text" }) }

    /** IPC: reads OmaCal's calendar list again, for the bar panel's Calendars menu. */
    function calendars(): string { return View.replyText("calendars", root.cmdCalendars()) }


    /** IPC: the config in use and where each key comes from, counts and times, and the last error; never titles. */
    function status(): string { return JSON.stringify(root.statusObject()) }
  }
}

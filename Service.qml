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
 * files and the theme folders, all watched.
 * Out: `shell.summon` calls; the IPC target `ominous`; writes only themes.json and service.json.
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
  // The overlay writes the mode here when the card's switch is toggled; this
  // side only reads it, so there is exactly one writer.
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
                                && root.serviceLoaded && userThemeFiles.status === FolderListModel.Ready
                                && shippedThemeFiles.status === FolderListModel.Ready

  property string configText: ""
  property var config: Logic.normalizeConfig(null, 1)
  // What the last read of ominous.json found wrong: keys Ominous does not use, values it refused,
  // or why the file could not be read. Shown by `status` and in the log, never on the card.
  property var unknownKeys: []
  // The keys ominous.json sets (Logic.parseConfig), for `defaults`.
  property var configSetKeys: []
  property var ignoredValues: []
  property string configError: ""
  property string stateText: ""
  readonly property string mode: Logic.resolveMode(root.stateText, root.config)
  // The `theme` command's choice (themes.json, written only here) over ominous.json's.
  property string themesStateText: ""
  readonly property var themeNames: Logic.resolveThemes(root.themesStateText, root.config)
  readonly property string themeError: [professionalTheme.picked.error, playfulTheme.picked.error, root.rotationError]
                                         .filter(function(e) { return e !== "" }).join("; ")
  // The playful strategy, or "" for a fixed playful theme; its pool and the next character.
  readonly property string strategy: Logic.isStrategy(root.themeNames.playful) ? root.themeNames.playful : ""
  // The counts make the folders' contents a dependency of the binding.
  readonly property var catalogNames: root.catalogNamesFor(userThemeFiles.count + shippedThemeFiles.count)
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
  // The agenda card on screen, so a refresh can follow its meeting (Logic.followShown), or
  // null. Set only when a summon succeeds; `test` and `preview` clear it.
  property var shown: null
  // When the countdown of the card on screen ends (epoch ms), 0 without one; set by summon().
  property real closingUntilMs: 0
  // When the hold of real alerts ends (epoch ms), 0 without one; set by the `hold` command, in
  // memory only, so a shell restart ends it.
  property real holdUntilMs: 0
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
    const at = Logic.pickTime(root.events, Date.now(), root.config, root.fired)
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
             savedThemes: Logic.parseThemeOverrides(root.themesStateText) }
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
   * @returns The same object.
   */
  function withLook(p: var, playful: var): var {
    var look = Logic.look(root.config, root.mode, { professional: professionalTheme.theme, playful: playful || playfulTheme.theme })
    for (const k in look) p[k] = look[k]
    return p
  }

  /**
   * The full payload for an agenda event.
   *
   * @param ev The event.
   */
  function payloadFor(ev: var): var { return root.withLook(Logic.eventPayload(ev), null) }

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
    if (!root.ready) return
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
    var ev = Logic.claimDue(root.events, Date.now(), root.config, root.fired)
    if (!ev) return
    const character = root.playfulName()
    const shownCharacter = root.shownName()
    const playful = playfulTheme.theme
    const ok = root.summon(root.payloadFor(ev))
    if (ok) {
      root.shown = Logic.shownFor(ev, root.config)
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
    if (r.action === "update" && root.summon(root.withLook(r.payload, root.shownPlayful))) {
      root.shown = r.next
      return
    }
    if (r.action !== "forget" && root.shell && typeof root.shell.hide === "function") root.shell.hide(root.pluginId)
    root.shown = null
  }

  /** Forgets alerts older than a day. */
  function prune(): void { Logic.pruneFired(root.fired, Date.now()) }

  FileView {
    path: root.configPath
    watchChanges: true
    printErrors: false
    onFileChanged: reload()
    onLoaded: {
      if (!root) return
      root.loadConfig(text())
      root.configLoaded = true
    }
    // A missing file is the normal case: the defaults, silently. Any other failure
    // (permissions, a directory) is reported, as a broken file is.
    onLoadFailed: function(error) {
      if (!root) return
      root.loadConfig("")
      root.configLoaded = true
      if (error !== FileViewError.FileNotFound) {
        root.configError = "config cannot be read, using defaults"
        root.log(root.configError)
      }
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

  FileView {
    id: stateFile
    path: root.dirsReady ? root.stateDir + "/state.json" : ""
    watchChanges: true
    printErrors: false
    onFileChanged: reload()
    onLoaded: {
      if (!root) return
      root.stateText = text()
      root.stateLoaded = true
    }
    onLoadFailed: {
      if (!root) return
      root.stateText = ""
      root.stateLoaded = true
    }
  }

  FileView {
    id: themesFile
    path: root.dirsReady ? root.stateDir + "/themes.json" : ""
    watchChanges: true
    atomicWrites: true
    printErrors: false
    onFileChanged: reload()
    onLoaded: {
      if (!root) return
      root.themesStateText = text()
      root.themesLoaded = true
    }
    onLoadFailed: {
      if (!root) return
      root.themesStateText = ""
      root.themesLoaded = true
    }
    onSaveFailed: {
      if (!root) return
      root.log("could not save the theme choice")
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

  /** The themes on disk (see Logic.themeCatalog). */
  function themeCatalog(): var { return Logic.themeCatalog(root.fileNames(userThemeFiles), root.fileNames(shippedThemeFiles)) }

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

  IpcHandler {
    target: "ominous"

    /** IPC: a synthetic meeting 60 s out, no calendar needed; shows the next character without using it up. */
    function test(): string {
      if (!root.cardReady()) return "not ready yet, try again"
      var now = Date.now()
      const ok = root.summon(root.withLook({ title: "Ominous test meeting", startMs: now + 60000, endMs: now + 30 * 60000,
                                             location: "Nowhere in particular", calendar: "test",
                                             url: "https://meet.google.com/" }, null))
      if (ok) {
        root.shown = null
        root.cardCharacter = root.shownName()
      }
      return ok ? "ok" : "failed"
    }

    /**
     * IPC: holds the card in one phase, to look at a theme: `preview "angry playful"`. Without a
     * mode the active one is used (and nothing is saved), and a long title is how to check that
     * text fits.
     *
     * @param spec "<phase> [mode] [title...]".
     */
    function preview(spec: string): string {
      if (!root.cardReady()) return "not ready yet, try again"
      var r = Logic.previewPayload(spec, Date.now())
      if (r.error) return r.error
      var p = root.withLook(r.payload, null)
      for (const k in r.overrides) p[k] = r.overrides[k]
      const ok = root.summon(p)
      if (ok) {
        root.shown = null
        root.cardCharacter = root.shownName()
      }
      return ok ? "ok" : "failed"
    }

    /** IPC: every theme on disk, where it comes from, which mode uses it, and the pool with a strategy. */
    function themes(): string {
      if (!root.ready) return "not ready yet, try again"
      return Logic.formatThemeList(root.themeCatalog(), root.themeNames, { exclude: root.serviceState.exclude, next: root.nextName })
    }

    /** IPC: the playful character the next real card will show (with a strategy). */
    function next(): string {
      if (!root.ready) return "not ready yet, try again"
      root.refreshNext()
      return Logic.formatNext(Logic.nextCommand("next", "", root.rotationContext()), root.themeNames.playful)
    }

    /**
     * IPC: pins a character for the next real card, e.g. `pin "boss"`; a repeat is allowed.
     *
     * @param spec A theme name.
     */
    function pin(spec: string): string {
      if (!root.ready) return "not ready yet, try again"
      root.refreshNext()
      const d = Logic.nextCommand("pin", spec, root.rotationContext())
      if (d.state) {
        root.saveService(d.state)
        root.refreshNext()
      }
      return Logic.formatNext(d, root.themeNames.playful)
    }

    /** IPC: the themes kept out of the pool, and the pool. */
    function excluded(): string {
      if (!root.ready) return "not ready yet, try again"
      return Logic.formatExclude(Logic.excludeCommand("excluded", "", root.rotationContext()))
    }

    /**
     * IPC: keeps a theme out of the pool, e.g. `exclude "boss"`; at least two stay in.
     *
     * @param spec A theme name.
     */
    function exclude(spec: string): string {
      if (!root.ready) return "not ready yet, try again"
      const d = Logic.excludeCommand("exclude", spec, root.rotationContext())
      if (d.state) root.saveService(d.state)
      return Logic.formatExclude(d)
    }

    /**
     * IPC: puts an excluded theme back in the pool, e.g. `include "boss"`.
     *
     * @param spec A theme name.
     */
    function include(spec: string): string {
      if (!root.ready) return "not ready yet, try again"
      const d = Logic.excludeCommand("include", spec, root.rotationContext())
      if (d.state) root.saveService(d.state)
      return Logic.formatExclude(d)
    }

    /** IPC: what moving to the latest defaults would change, and what stays because you chose it. Changes nothing. */
    function defaults(): string {
      if (!root.ready) return "not ready yet, try again"
      return Logic.formatDefaults(Logic.defaultsCommand("defaults", "", root.defaultsContext()))
    }

    /**
     * IPC: moves to a set of defaults: `adopt "latest"` or `adopt "1"`. Choices made in
     * ominous.json, with the switch or with `theme` are never changed.
     *
     * @param spec "latest" or an epoch number.
     */
    function adopt(spec: string): string {
      if (!root.ready) return "not ready yet, try again"
      const d = Logic.defaultsCommand("adopt", spec, root.defaultsContext())
      if (d.state) root.saveService(d.state)
      return Logic.formatDefaults(d)
    }

    /**
     * IPC: chooses a theme, e.g. `theme "shiba"`, `theme "marine professional"`,
     * `theme "reset [mode]"`. Saved to themes.json, never to ominous.json; applies from the
     * next alert.
     *
     * @param spec "<name> [mode]" or "reset [mode]".
     */
    function theme(spec: string): string {
      // Before the folders are ready the state file has no path, so a write would be lost, and
      // the theme folders may not be listed yet, so a theme would be "not found". A folder that
      // does not exist ends Ready too, so this never waits forever.
      if (!root.ready) return "not ready yet, try again"
      var names = root.themeCatalog().map(function(t) { return t.name })
      var r = Logic.themeCommand(spec, Logic.parseThemeOverrides(root.themesStateText), names, root.mode)
      if (r.error) return r.error
      var text = JSON.stringify(r.overrides) + "\n"
      root.themesStateText = text   // takes effect now; the file catches up
      themesFile.setText(text)
      return r.message
    }

    /**
     * IPC: holds real alerts for a while, for development captures: `hold 30` (whole seconds, at
     * most 60); `hold 0` ends it. It ends by itself; `test` and `preview` still work.
     *
     * @param spec The seconds.
     */
    function hold(spec: string): string {
      const r = Logic.holdCommand(spec, Date.now())
      if (r.error) return r.error
      root.holdUntilMs = r.untilMs
      if (r.untilMs === 0) root.follow()
      return r.message
    }

    /**
     * IPC: the complete effective config as text for ominous.json: your values, the defaults for
     * the rest, each key under a one-line comment, and the unknown keys and refused values of
     * your file named at the top. Prints only; no file is written.
     */
    function config(): string {
      if (!root.ready) return "not ready yet, try again"
      return Logic.formatConfig(root.config, root.unknownKeys, root.ignoredValues)
    }

    /** IPC: the config and what is wrong with the file, counts and times, and the last error; never titles. */
    function status(): string {
      var s = Logic.statusSnapshot(root.events, root.config, Date.now())
      return JSON.stringify({
        config: root.config,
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
        cardCharacter: root.cardCharacter,
        events: s.events,
        upcomingAlertable: s.upcomingAlertable,
        nextStart: s.nextStart,
        lastFetch: root.lastFetchMs ? new Date(root.lastFetchMs).toISOString() : null,
        lastError: root.lastError,
        holdSeconds: Logic.holdLeft(root.holdUntilMs, Date.now())
      })
    }
  }
}

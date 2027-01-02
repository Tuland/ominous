import QtQuick
import Quickshell.Io

/**
 * Writes one file whole, and is the only thing in Ominous that writes one. A bare FileView skips a text equal
 * to the last one it read or wrote, with no signal and without a look at the file, which may have changed since.
 * An empty path makes the view forget that text, so every `write` reaches the file and ends in `onSaved` or
 * `onSaveFailed`.
 *
 * Two limits of FileView stay. An empty text is not written: it is what the emptied view holds. And `write` is
 * never called from the writer's own `onSaved` or `onSaveFailed`: the signal of that save would be lost.
 *
 * In: `file`, the path, which `write` reads at each call.
 * Out: the file, and `onSaved` or `onSaveFailed` once for each `write`.
 */
FileView {
  id: writer

  property string file: ""

  preload: false
  atomicWrites: true
  printErrors: false

  /**
   * Replaces the file; with `blockWrites`, before it returns.
   *
   * @param text The new text, not empty.
   */
  function write(text: string): void {
    writer.path = ""
    writer.path = writer.file
    writer.setText(text)
  }
}

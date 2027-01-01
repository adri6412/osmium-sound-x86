'use strict';

/**
 * Tells a Raspberry Pi image that takes the first-boot choices from any other
 * file, for images picked from disk (a downloaded one says so in its manifest).
 */

const { supportsSetup } = require('../helper/rpi-setup');

const PROCESS_EVENTS = ['uncaughtException', 'unhandledRejection'];

/**
 * balena-image-fs brings in an Emscripten build that installs process-wide
 * handlers which rethrow whatever reaches them. In the main process that would
 * turn any stray rejection into a crash, so they are taken off again.
 */
function loadImageFs() {
  const before = PROCESS_EVENTS.map((name) => new Set(process.listeners(name)));
  const imageFs = require('balena-image-fs');
  PROCESS_EVENTS.forEach((name, i) => {
    for (const fn of process.listeners(name)) {
      if (!before[i].has(fn)) process.removeListener(name, fn);
    }
  });
  return imageFs;
}

async function isRaspberryImage(file) {
  const { interact } = loadImageFs();
  const { FileDisk, withOpenFile } = require('file-disk');
  return supportsSetup(file, { interact, FileDisk, withOpenFile });
}

module.exports = { isRaspberryImage };

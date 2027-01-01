'use strict';

/**
 * The steps between "permission granted" and the first byte written.
 *
 * etcher-sdk does these silently and with very generous patience. On Windows,
 * opening the drive runs `diskpart clean` with no time limit at all, and then
 * retries a refused open 150 times with a growing pause, which adds up to about
 * 19 minutes. From the outside both look like a write that never starts, so
 * every step here has a name and a deadline.
 */

const childProcess = require('node:child_process');
const fsp = require('node:fs').promises;

const DEADLINE_MS = 2 * 60 * 1000;
// How long to insist on having a busy Windows drive exclusively.
const EXCLUSIVE_MS = 10 * 1000;

/** Rejects with `code` if the work has not settled in time. */
async function withDeadline(work, { ms = DEADLINE_MS, code, describe }) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`no answer after ${Math.round(ms / 1000)} s: ${describe()}`);
      err.code = code;
      reject(err);
    }, ms);
  });
  try {
    return await Promise.race([work(), expired]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Opens an etcher-sdk BlockDevice, or fails saying which step held it up.
 *
 * The SDK swallows the error behind each retry and keeps its diskpart process
 * to itself, so both are observed from here for as long as the open lasts.
 *
 * On Windows the SDK asks for the drive exclusively, which any other open handle
 * is enough to refuse: an antivirus, an indexer, a vendor's disk tool. When the
 * refusal lasts, the drive is opened shared instead. That is safe here because
 * diskpart has already removed every volume, the SDK writes the partition table
 * last so none comes back mid-write, and the result is verified. A holder that
 * does not allow others to write still refuses us.
 *
 * Resolves to { shared }, for the log. A caller that gets ETIMEDOUT must exit: the SDK cannot be told to stop, and
 * a later retry of its own would otherwise still take hold of the drive.
 */
async function openDrive(device, {
  ms, exclusiveMs = EXCLUSIVE_MS, exclusiveFlag = 0, platform = process.platform,
} = {}) {
  const paths = [device.path, device.raw, device.device].filter(Boolean);
  const execFile = childProcess.execFile;
  const open = fsp.open;
  let step = 'opening the drive';
  let lastError = null;
  let diskpart = null;
  let busySince = null;
  let shared = false;

  childProcess.execFile = function observedExecFile(command, ...rest) {
    const child = execFile.call(this, command, ...rest);
    if (command === 'diskpart') {
      step = 'diskpart clean';
      diskpart = child;
      child.once('exit', (exitCode) => {
        diskpart = null;
        if (exitCode) lastError = new Error(`diskpart exited with ${exitCode}`);
      });
    }
    return child;
  };
  fsp.open = async function observedOpen(target, flags, ...rest) {
    if (!paths.includes(target)) return open.call(this, target, flags, ...rest);
    step = 'opening the drive';
    shared = platform === 'win32' && exclusiveFlag !== 0
      && busySince !== null && Date.now() - busySince >= exclusiveMs;
    try {
      // eslint-disable-next-line no-bitwise
      return await open.call(this, target, shared ? flags & ~exclusiveFlag : flags, ...rest);
    } catch (err) {
      lastError = err;
      if (err.code === 'EBUSY' && busySince === null) busySince = Date.now();
      throw err;
    }
  };

  try {
    await withDeadline(() => device.open(), {
      ms,
      code: 'ETIMEDOUT',
      describe: () => step + (lastError ? ` (${lastError.message})` : ''),
    });
    return { shared };
  } catch (err) {
    // Left running, it could still wipe whatever disk has this number by then.
    if (diskpart) diskpart.kill();
    throw err;
  } finally {
    childProcess.execFile = execFile;
    fsp.open = open;
  }
}

/**
 * Calls back once the process with this id is gone. The elevated helper is not
 * a child the window can take down with it: without this, closing the window
 * left it running, holding the drive against the next attempt.
 */
function whenGone(pid, onGone, everyMs = 2000) {
  const timer = setInterval(() => {
    try {
      process.kill(pid, 0);
    } catch (err) {
      if (err.code !== 'ESRCH') return;      // EPERM: alive, and someone else's
      clearInterval(timer);
      onGone();
    }
  }, everyMs);
  timer.unref();
  return timer;
}

module.exports = { withDeadline, openDrive, whenGone, DEADLINE_MS };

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
 * A caller that gets ETIMEDOUT must exit: the SDK cannot be told to stop, and
 * a later retry of its own would otherwise still take hold of the drive.
 */
async function openDrive(device, { ms } = {}) {
  const paths = [device.path, device.raw, device.device].filter(Boolean);
  const execFile = childProcess.execFile;
  const open = fsp.open;
  let step = 'opening the drive';
  let lastError = null;
  let diskpart = null;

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
  fsp.open = async function observedOpen(target, ...rest) {
    if (!paths.includes(target)) return open.call(this, target, ...rest);
    step = 'opening the drive';
    try {
      return await open.call(this, target, ...rest);
    } catch (err) {
      lastError = err;
      throw err;
    }
  };

  try {
    await withDeadline(() => device.open(), {
      ms,
      code: 'ETIMEDOUT',
      describe: () => step + (lastError ? ` (${lastError.message})` : ''),
    });
  } catch (err) {
    // Left running, it could still wipe whatever disk has this number by then.
    if (diskpart) diskpart.kill();
    throw err;
  } finally {
    childProcess.execFile = execFile;
    fsp.open = open;
  }
}

module.exports = { withDeadline, openDrive, DEADLINE_MS };

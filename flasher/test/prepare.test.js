'use strict';

/**
 * The wait before the first byte. On Windows a drive held by another program
 * used to leave the window on "Writing" for up to 19 minutes with no sign of
 * why, because etcher-sdk retries in silence.
 */

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { openDrive } = require('../helper/prepare');

test('a drive that stays refused fails in time, with the reason', async () => {
  const before = [fs.promises.open, childProcess.execFile];
  const missing = path.join(__dirname, 'no-such-drive');
  const device = {
    raw: missing,
    async open() {
      for (;;) {
        try { await fs.promises.open(missing, 'r'); return; } catch (_) { /* as the SDK does */ }
        await new Promise((r) => { setTimeout(r, 10); });
        if (fs.promises.open === before[0]) return;
      }
    },
  };
  await assert.rejects(openDrive(device, { ms: 100 }), (err) => {
    assert.equal(err.code, 'ETIMEDOUT');
    assert.match(err.message, /opening the drive \(ENOENT/);
    return true;
  });
  assert.deepEqual([fs.promises.open, childProcess.execFile], before, 'the observers were left in place');
});

test('a diskpart that never returns is named and stopped', async () => {
  const original = childProcess.execFile;
  let child;
  childProcess.execFile = (_command, _args, _options, done) => {
    child = original(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], done);
    return child;
  };
  try {
    const device = {
      open: () => new Promise((resolve) => {
        childProcess.execFile('diskpart', ['/s', 'x'], {}, () => resolve());
      }),
    };
    await assert.rejects(openDrive(device, { ms: 100 }), /diskpart clean/);
    assert.equal(child.killed, true);
  } finally {
    childProcess.execFile = original;
    if (child) child.kill();
  }
});

test('a drive that opens is left alone, and an ordinary refusal passes through', async () => {
  let opened = 0;
  await openDrive({ open: async () => { opened += 1; } });
  assert.equal(opened, 1);
  await assert.rejects(openDrive({ open: async () => { throw new Error('EPERM'); } }), /^Error: EPERM$/);
});

test('every stage the helper announces has a title', () => {
  const writer = fs.readFileSync(path.join(__dirname, '..', 'helper', 'writer.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'src', 'renderer.js'), 'utf8');
  for (const stage of ['preparing', 'flashing', 'formatting']) {
    assert.ok(writer.includes(`'${stage}'`), stage);
    assert.equal((renderer.match(new RegExp(`'work\\.${stage}':`, 'g')) || []).length, 2, stage);
  }
});

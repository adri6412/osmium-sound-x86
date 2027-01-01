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

const { openDrive, whenGone } = require('../helper/prepare');

test('a drive that stays refused fails in time, with the reason', async () => {
  const before = [fs.promises.open, childProcess.execFile];
  const missing = path.join(__dirname, 'no-such-drive');
  let over = false;
  const device = {
    raw: missing,
    async open() {
      while (!over) {
        try { await fs.promises.open(missing, 'r'); return; } catch (_) { /* as the SDK does */ }
        await new Promise((r) => { setTimeout(r, 10); });
      }
    },
  };
  await assert.rejects(openDrive(device, { ms: 1500 }), (err) => {
    assert.equal(err.code, 'ETIMEDOUT');
    assert.match(err.message, /opening the drive \(ENOENT/);
    return true;
  });
  over = true;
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
    await assert.rejects(openDrive(device, { ms: 1500 }), /diskpart clean/);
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

/** Opens the way the SDK does: again and again while the drive is busy. */
function busyDrive(accepts) {
  const seen = [];
  const original = fs.promises.open;
  fs.promises.open = async (_target, flags) => {
    seen.push(flags);
    if (accepts(flags)) return {};
    throw Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY' });
  };
  const device = {
    raw: 'drive',
    async open() {
      for (let i = 0; i < 2000; i += 1) {
        try { await fs.promises.open('drive', 0b110); return; } catch (_) { /* again */ }
        await new Promise((r) => { setTimeout(r, 5); });
      }
    },
  };
  return { device, seen, restore: () => { fs.promises.open = original; } };
}

test('a busy Windows drive is opened shared, but only after insisting', async () => {
  const d = busyDrive((flags) => !(flags & 0b100));
  try {
    const res = await openDrive(d.device, { platform: 'win32', exclusiveFlag: 0b100, exclusiveMs: 250, ms: 5000 });
    assert.deepEqual(res, { shared: true });
    assert.ok(d.seen.filter((f) => f === 0b110).length > 1, 'gave up on exclusive access at once');
    assert.equal(d.seen.at(-1), 0b010, 'another flag was lost');
  } finally { d.restore(); }
});

test('elsewhere, and on a free drive, access stays exclusive', async () => {
  const free = busyDrive(() => true);
  try {
    assert.deepEqual(await openDrive(free.device, { platform: 'win32', exclusiveFlag: 0b100 }), { shared: false });
  } finally { free.restore(); }
  const linux = busyDrive(() => false);
  try {
    await assert.rejects(
      openDrive(linux.device, { platform: 'linux', exclusiveFlag: 0b100, exclusiveMs: 0, ms: 1500 }), /EBUSY/);
    assert.ok(linux.seen.every((f) => f === 0b110));
  } finally { linux.restore(); }
});

test('the helper notices when the window that started it is gone', async () => {
  const child = childProcess.spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
  let gone = false;
  const keepAlive = setInterval(() => {}, 1000);
  const timer = whenGone(child.pid, () => { gone = true; }, 20);
  try {
    await new Promise((r) => { setTimeout(r, 100); });
    assert.equal(gone, false);
    child.kill();
    await new Promise((r) => { child.once('exit', r); });
    await new Promise((r) => { setTimeout(r, 100); });
    assert.equal(gone, true);
  } finally { clearInterval(timer); clearInterval(keepAlive); child.kill(); }
});

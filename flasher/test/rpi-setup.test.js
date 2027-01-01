'use strict';

/**
 * The Raspberry first-boot choices: what is derived from them, and that they
 * reach the card through the real helper without disturbing anything else.
 */

const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const rpi = require('../helper/rpi-setup');
const { makeRpiImage, readBoot, CONFIG } = require('./support/rpi-image');

const panels = rpi.loadPanels();
const WAVESHARE = panels.find((p) => p.id === 'waveshare-7-0-c');

async function withDir(fn) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'osmium-rpi-'));
  try { return await fn(dir); } finally { await fsp.rm(dir, { recursive: true, force: true }); }
}

test('the panel catalogue is well formed', () => {
  assert.ok(panels.length > 5);
  assert.equal(new Set(panels.map((p) => p.id)).size, panels.length, 'duplicate ids');
  for (const p of panels) {
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert.ok(p.name);
    assert.match(rpi.overlayValue(p), /^[A-Za-z0-9,._=-]*$/);
    assert.match(p.overlay_touch || '', /^[A-Za-z0-9,._=-]*$/);
  }
});

test('the Wi-Fi key matches the IEEE 802.11i test vectors', () => {
  assert.equal(rpi.derivePsk('IEEE', 'password'),
    'f42c6fc52df0ebef9ebb4b90b38a5f902e83fe1b135a70e23aed762e9710a12e');
  assert.equal(rpi.derivePsk('ThisIsASSID', 'ThisIsAPassword'),
    '0dc0d6eb90555ed6419756b9a15ec3e3209b63df707dd508d14581f8982721af');
});

test('invalid choices are refused, and the password is not in the result', () => {
  const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
  assert.equal(code(() => rpi.buildSetup({ display: 'nope' })), 'ESETUP');
  for (const ssid of ['', 'x'.repeat(33), 'caffè', 'a\nb']) {
    assert.equal(code(() => rpi.buildSetup({ wifi: { ssid, password: '' } })), 'ESSID', ssid);
  }
  for (const password of ['short', 'x'.repeat(64), 'passwordè']) {
    assert.equal(code(() => rpi.buildSetup({ wifi: { ssid: 'net', password } })), 'EWIFIPASS');
  }
  const setup = rpi.buildSetup({ display: WAVESHARE.id, wifi: { ssid: 'net', password: 'hunter2hunter2' } });
  assert.match(setup.wifi.psk, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(setup).includes('hunter2'));
  assert.equal(rpi.buildSetup({ wifi: { ssid: 'open', password: '' } }).wifi.psk, '');
});

test('the config.txt block is rewritten in place and only there', () => {
  const out = rpi.renderConfig(CONFIG, WAVESHARE);
  assert.match(out, /# >>> osmium-dsi\n# DSI panel[^\n]*\ndtoverlay=vc4-kms-dsi-waveshare-panel,7_0_inchC\n# <<< osmium-dsi\n/);
  assert.equal(rpi.renderConfig(out, WAVESHARE), out, 'not idempotent');
  assert.equal(rpi.renderConfig(out, panels.find((p) => p.id === 'official-auto')), CONFIG);
  assert.throws(() => rpi.renderConfig('nothing here\n', WAVESHARE), { code: 'ENOSETUP' });
});

const flasher = path.join(__dirname, '..');

/**
 * A file standing in for the card, and the module that makes helper/writer.js
 * take it for one, with the same hardware steps held back as in write.test.js.
 */
async function fakeCard(dir, size) {
  const device = path.join(dir, 'card');
  await fsp.writeFile(device, '');
  await fsp.truncate(device, size + 1024 * 1024);
  const shim = path.join(dir, 'shim.js');
  await fsp.writeFile(shim, `
    const req = require('node:module').createRequire(${JSON.stringify(path.join(flasher, 'package.json'))});
    req('drivelist').list = async () => [{
      device: ${JSON.stringify(device)}, raw: ${JSON.stringify(device)}, devicePath: 'x',
      size: ${size + 1024 * 1024}, isSystem: false, isReadOnly: false, isRemovable: true,
      isUSB: true, isCard: true, isVirtual: false, mountpoints: [], blockSize: 512,
      logicalBlockSize: 512, description: 'card', displayName: 'card', busType: 'USB', error: null,
    }];
    req('etcher-sdk/build/lazy').getUnmountDisk = () => async () => {};
    req('etcher-sdk/build/diskpart').clean = async () => {};
    req('@ronomon/direct-io').getAlignedBuffer = (n) => Buffer.alloc(n);
    process.versions.electron = process.versions.electron || 'test';
    require('node:fs').writeFileSync(${JSON.stringify(path.join(dir, 'argv.json'))}, JSON.stringify(process.argv));
  `);
  return { device, shim };
}

/** Runs helper/writer.js itself. */
async function runHelper(dir, { image, size, setup }) {
  const { device, shim } = await fakeCard(dir, size);
  const progress = path.join(dir, 'progress.jsonl');
  const setupFile = path.join(dir, 'setup.json');
  await fsp.rm(progress, { force: true });
  await fsp.writeFile(setupFile, JSON.stringify(setup));
  const args = ['-r', shim, path.join(flasher, 'helper', 'writer.js'), '--approot', flasher,
    '--device', device, '--progress', progress, '--image', image,
    '--expect-size', String(size), '--setup', setupFile];
  await new Promise((resolve) => {
    require('node:child_process').execFile(process.execPath, args, () => resolve());
  });
  const raw = await fsp.readFile(progress, 'utf8');
  const events = raw.trim().split('\n').map((l) => JSON.parse(l));
  return { device, raw, last: events[events.length - 1], events };
}

const digest = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

test('the choices reach the card, and nothing else changes', async () => {
  await withDir(async (dir) => {
    const image = path.join(dir, 'osmium-rpi.img');
    const { parts, size } = await makeRpiImage(image, { overlays: [WAVESHARE.overlay] });
    const before = await fsp.readFile(image);
    const setup = rpi.buildSetup({ display: WAVESHARE.id, wifi: { ssid: "Casa d'Oro", password: 'password1' } });

    const res = await runHelper(dir, { image, size, setup });
    assert.equal(res.last.type, 'done', JSON.stringify(res.last));
    assert.ok(res.events.some((e) => e.stage === 'verifying'), 'the verify pass did not run');
    assert.deepEqual(res.events.filter((e) => e.type === 'stage').map((e) => [e.stage, e.step]),
      [['preparing', undefined], ['preparing', 'configure'], ['preparing', 'open'], ['flashing', undefined]]);
    assert.ok(!res.raw.includes(setup.wifi.psk) && !res.raw.includes('Casa'), 'choices leaked');

    const boot = await readBoot(res.device, ['config.txt', 'osmium-setup.json', 'cmdline.txt']);
    assert.equal(boot['config.txt'], rpi.renderConfig(CONFIG, WAVESHARE));
    assert.deepEqual(JSON.parse(boot['osmium-setup.json']), setup);
    assert.equal(boot['cmdline.txt'], 'root=PARTUUID=x\n');

    const after = (await fsp.readFile(res.device)).subarray(0, size);
    const bootA = parts[1];
    assert.equal(digest(after.subarray(0, bootA.offset)), digest(before.subarray(0, bootA.offset)));
    const rest = bootA.offset + bootA.size;
    assert.equal(digest(after.subarray(rest)), digest(before.subarray(rest)));
    assert.equal(digest(await fsp.readFile(image)), digest(before), 'the source image was modified');
  });
});

test('an image that cannot take the choices is refused before writing', async () => {
  await withDir(async (dir) => {
    const image = path.join(dir, 'old.img');
    const setup = rpi.buildSetup({ display: WAVESHARE.id });
    for (const [opts, code] of [
      [{ marker: false, overlays: [WAVESHARE.overlay] }, 'ENOSETUP'],
      [{ overlays: [] }, 'ENOPANEL'],
    ]) {
      const { size } = await makeRpiImage(image, opts);
      const res = await runHelper(dir, { image, size, setup });
      assert.equal(res.last.type, 'error');
      assert.equal(res.last.code, code);
      const fd = fs.openSync(res.device, 'r');
      const head = Buffer.alloc(1024 * 1024);
      fs.readSync(fd, head, 0, head.length, 0);
      fs.closeSync(fd);
      assert.ok(head.every((b) => b === 0), 'the card was touched');
    }
  });
});

// POSIX only: on Windows the write always goes through the elevation prompt.
test('the password never leaves the app, and the setup file never outlives the write',
  { skip: process.platform === 'win32' }, async () => {
    const { writeElevated } = require('../src/elevate');
    await withDir(async (dir) => {
      const image = path.join(dir, 'osmium-rpi.img');
      const saved = { TMPDIR: process.env.TMPDIR, NODE_OPTIONS: process.env.NODE_OPTIONS };
      try {
        for (const marker of [true, false]) {
          const { size } = await makeRpiImage(image, { marker, overlays: [WAVESHARE.overlay] });
          const { device, shim } = await fakeCard(dir, size);
          process.env.TMPDIR = dir;
          process.env.NODE_OPTIONS = `--require ${shim}`;

          const events = [];
          const write = writeElevated({
            devicePath: device,
            imagePath: image,
            expectSize: size,
            setup: { display: WAVESHARE.id, wifi: { ssid: 'HomeNet', password: 'hunter2hunter2' } },
            onEvent: (e) => events.push(e),
          });
          if (marker) await write; else await assert.rejects(write, { code: 'ENOSETUP' });

          const argv = await fsp.readFile(path.join(dir, 'argv.json'), 'utf8');
          const psk = rpi.derivePsk('HomeNet', 'hunter2hunter2');
          assert.match(argv, /--setup/);
          for (const secret of ['hunter2', 'HomeNet', psk]) {
            assert.ok(!argv.includes(secret), 'a secret is on the command line');
            assert.ok(!JSON.stringify(events).includes(secret), 'a secret is in the events');
          }
          const left = (await fsp.readdir(dir)).filter((f) => f.endsWith('.setup.json'));
          assert.deepEqual(left, [], 'the setup file was left behind');
          if (marker) assert.equal(JSON.parse((await readBoot(device, ['osmium-setup.json']))['osmium-setup.json']).wifi.psk, psk);
        }
      } finally {
        for (const [k, v] of Object.entries(saved)) {
          if (v === undefined) delete process.env[k]; else process.env[k] = v;
        }
      }
    });
  });

test('a local Raspberry image is recognised, and no crash handler is left behind', async () => {
  await withDir(async (dir) => {
    const yes = path.join(dir, 'new.img');
    const old = path.join(dir, 'old.img');
    const other = path.join(dir, 'other.iso');
    await makeRpiImage(yes, {});
    await makeRpiImage(old, { marker: false });
    await fsp.writeFile(other, crypto.randomBytes(1024 * 1024));
    const child = `
      const count = () => process.listenerCount('uncaughtException') + process.listenerCount('unhandledRejection');
      const before = count();
      const { isRaspberryImage } = require(${JSON.stringify(path.join(flasher, 'src', 'rpi-support.js'))});
      (async () => {
        const out = [];
        for (const f of process.argv.slice(1)) out.push(await isRaspberryImage(f));
        console.log(JSON.stringify([out, count() - before]));
      })();`;
    const { stdout } = await require('node:util').promisify(require('node:child_process').execFile)(
      process.execPath, ['-e', child, yes, old, other],
    );
    assert.deepEqual(JSON.parse(stdout), [[true, false, false], 0]);
  });
});

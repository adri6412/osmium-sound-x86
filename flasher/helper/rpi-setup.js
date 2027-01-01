'use strict';

/**
 * First-boot choices for the Raspberry Pi image: the DSI panel and the Wi-Fi.
 *
 * A DSI panel that is not the official one stays dark until its overlay is in
 * config.txt, and the VideoCore firmware reads that file before the kernel
 * exists. Somebody with such a panel and neither HDMI nor Ethernet can
 * therefore not reach the setup that would let them choose it. Writing the
 * choice together with the image is what breaks that circle.
 *
 * Two things land on the boot FAT of slot A:
 *   - the overlay, inside the managed "osmium-dsi" block of config.txt, exactly
 *     as the appliance's hifi-rpi-dsioverlay.sh would render it;
 *   - osmium-setup.json, which hifi-rpi-setup-import.py reads once on the first
 *     boot (it saves the panel so that updates keep it, creates the Wi-Fi
 *     profile) and then deletes.
 *
 * The edits are applied to the image as it streams to the card, not to the
 * card afterwards: the verify pass covers them, the cached image stays as it
 * was signed, and nothing has to reopen a card the system may have mounted.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const BOOT_PARTITION = 2;                       // hifi-boot-a, see build-image-rpi.sh
const MARKER_FILE = '/osmium-setup.supported';  // put there by hifi-rpi-bootfat.sh
const SETUP_FILE = '/osmium-setup.json';
const CONFIG_FILE = '/config.txt';
const BLOCK_BEGIN = '# >>> osmium-dsi';
const BLOCK_END = '# <<< osmium-dsi';
const BLOCK_NOTE = '# DSI panel overlay — managed by hifi-rpi-dsioverlay.sh, do NOT edit by hand.';

const CATALOGUE = path.join(__dirname, '..', 'assets', 'display-panels.json');

class SetupError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function loadPanels(file = CATALOGUE) {
  return JSON.parse(fs.readFileSync(file, 'utf8')).panels;
}

/** The dtoverlay payload of a panel, '' for the auto-detected one. */
function overlayValue(panel) {
  if (!panel.overlay) return '';
  return panel.overlay_params ? `${panel.overlay},${panel.overlay_params}` : panel.overlay;
}

/** Same rules the appliance applies: printable ASCII, and WPA2's own limits. */
function checkWifi({ ssid, password }) {
  if (!/^[\x20-\x7e]{1,32}$/.test(ssid || '')) {
    throw new SetupError('ESSID', 'the network name must be 1 to 32 plain characters');
  }
  if (password && !/^[\x20-\x7e]{8,63}$/.test(password)) {
    throw new SetupError('EWIFIPASS', 'the Wi-Fi password must be 8 to 63 plain characters');
  }
}

/** WPA2 pre-shared key, so that the password itself is never written down. */
function derivePsk(ssid, password) {
  return crypto.pbkdf2Sync(password, ssid, 4096, 32, 'sha1').toString('hex');
}

/** What the user typed → what goes on the card. Throws on anything invalid. */
function buildSetup({ display = '', wifi = null }, panels = loadPanels()) {
  if (display && !panels.some((p) => p.id === display)) {
    throw new SetupError('ESETUP', 'unknown display');
  }
  const setup = { v: 1, display };
  if (wifi) {
    checkWifi(wifi);
    setup.wifi = { ssid: wifi.ssid, psk: wifi.password ? derivePsk(wifi.ssid, wifi.password) : '' };
  }
  return setup;
}

/** The same rewrite hifi-rpi-dsioverlay.sh performs, for a file that has the block. */
function renderConfig(text, panel) {
  const lines = text.split('\n');
  const from = lines.indexOf(BLOCK_BEGIN);
  const to = lines.indexOf(BLOCK_END, from + 1);
  if (from === -1 || to === -1) throw new SetupError('ENOSETUP', 'config.txt has no display block');

  const body = [BLOCK_NOTE];
  for (const value of [overlayValue(panel), panel.overlay_touch || '']) {
    if (!value) continue;
    if (/[^A-Za-z0-9,._=-]/.test(value)) throw new SetupError('ESETUP', 'invalid overlay value');
    body.push(`dtoverlay=${value}`);
  }
  lines.splice(from + 1, to - from - 1, ...body);
  return lines.join('\n');
}

async function exists(fat, file) {
  try {
    await fat.promises.stat(file);
    return true;
  } catch (_) {
    return false;
  }
}

/** Applies a built setup to the boot FAT of `disk` (a file-disk Disk). */
async function applySetup(disk, setup, { interact, panels = loadPanels() }) {
  await interact(disk, BOOT_PARTITION, async (fat) => {
    // Images from before this feature would ignore the file, and leave a
    // Wi-Fi key lying on the card for good.
    if (!(await exists(fat, MARKER_FILE))) {
      throw new SetupError('ENOSETUP', 'this image does not support choosing the display and the Wi-Fi here');
    }
    const panel = panels.find((p) => p.id === setup.display);
    if (setup.display && !panel) throw new SetupError('ESETUP', 'unknown display');
    if (panel) {
      if (panel.overlay && !(await exists(fat, `/overlays/${panel.overlay}.dtbo`))) {
        throw new SetupError('ENOPANEL', `this image has no driver for ${panel.name}`);
      }
      const config = await fat.promises.readFile(CONFIG_FILE, { encoding: 'utf8' });
      await fat.promises.writeFile(CONFIG_FILE, renderConfig(config, panel));
    }
    await fat.promises.writeFile(SETUP_FILE, `${JSON.stringify(setup)}\n`);
  });
}

/** Whether the image file is a Raspberry one that takes these choices. */
async function supportsSetup(imagePath, { interact, FileDisk, withOpenFile }) {
  try {
    return await withOpenFile(imagePath, 'r', async (handle) => interact(
      new FileDisk(handle, true), BOOT_PARTITION, (fat) => exists(fat, MARKER_FILE),
    ));
  } catch (_) {
    return false;             // not this layout, or not a disk image at all
  }
}

module.exports = {
  SetupError, BOOT_PARTITION, MARKER_FILE, SETUP_FILE,
  loadPanels, overlayValue, checkWifi, derivePsk, buildSetup, renderConfig,
  applySetup, supportsSetup,
};

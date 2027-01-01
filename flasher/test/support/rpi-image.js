'use strict';

/**
 * A miniature Raspberry image: the GPT layout build-image-rpi.sh produces, with
 * a real FAT32 in the slot-A boot partition and recognisable bytes elsewhere.
 * Built in plain JS so the tests run on every platform the app is built on.
 */

const crypto = require('node:crypto');
const fsp = require('node:fs/promises');
const zlib = require('node:zlib');

const fat32 = require('../../helper/fat32');
const { FileDisk, withOpenFile } = require('file-disk');
const { interact } = require('balena-image-fs');

const SECTOR = 512;
const MIB = 1024 * 1024;
// name, size in MiB. The boot FAT is as large as FAT32's minimum cluster count
// asks for with the 4 KiB clusters fat32.js uses.
const LAYOUT = [['hifi-rpifw', 2], ['hifi-boot-a', 264], ['hifi-boot-b', 2],
  ['hifi-root-a', 4], ['hifi-root-b', 2], ['hifi-data-grow', 2]];
const FAT_TYPE = Buffer.from('a2a0d0ebe5b9334487c068b6b72699c7', 'hex');

const CONFIG = `# Osmium Sound
dtparam=audio=off
# >>> osmium-dac
# <<< osmium-dac
# >>> osmium-dsi
# DSI panel overlay — managed by hifi-rpi-dsioverlay.sh, do NOT edit by hand.
# <<< osmium-dsi
# trailing comment
`;

function gpt(totalSectors, parts) {
  const entries = Buffer.alloc(128 * 128);
  parts.forEach((p, i) => {
    const o = i * 128;
    FAT_TYPE.copy(entries, o);
    crypto.randomBytes(16).copy(entries, o + 16);
    entries.writeBigUInt64LE(BigInt(p.first), o + 32);
    entries.writeBigUInt64LE(BigInt(p.last), o + 40);
    entries.writeBigUInt64LE(4n, o + 48);                // LegacyBIOSBootable
    entries.write(p.name, o + 56, 'utf16le');
  });
  const h = Buffer.alloc(SECTOR);
  h.write('EFI PART', 0, 'ascii');
  h.writeUInt32LE(0x00010000, 8);
  h.writeUInt32LE(92, 12);
  h.writeBigUInt64LE(1n, 24);
  h.writeBigUInt64LE(BigInt(totalSectors - 1), 32);
  h.writeBigUInt64LE(34n, 40);
  h.writeBigUInt64LE(BigInt(totalSectors - 34), 48);
  crypto.randomBytes(16).copy(h, 56);
  h.writeBigUInt64LE(2n, 72);
  h.writeUInt32LE(128, 80);
  h.writeUInt32LE(128, 84);
  h.writeUInt32LE(zlib.crc32(entries), 88);
  h.writeUInt32LE(zlib.crc32(h.subarray(0, 92)), 16);
  const mbr = Buffer.alloc(SECTOR);
  mbr[0x1be + 4] = 0xee;
  mbr.writeUInt32LE(1, 0x1be + 8);
  mbr.writeUInt32LE(totalSectors - 1, 0x1be + 12);
  mbr.writeUInt16LE(0xaa55, 0x1fe);
  return Buffer.concat([mbr, h, entries]);
}

/** Writes the image to `file` and returns where its partitions are. */
async function makeRpiImage(file, { marker = true, overlays = [], config = CONFIG } = {}) {
  let lba = 2048;
  const parts = LAYOUT.map(([name, mib]) => {
    const first = lba;
    lba += (mib * MIB) / SECTOR;
    return { name, first, last: lba - 1, offset: first * SECTOR, size: mib * MIB };
  });
  const total = lba + 2048;
  const handle = await fsp.open(file, 'w+');
  try {
    await handle.truncate(total * SECTOR);
    await handle.write(gpt(total, parts), 0, undefined, 0);
    for (const p of parts) {
      if (p.name !== 'hifi-boot-a') {
        await handle.write(crypto.randomBytes(p.size), 0, undefined, p.offset);
      }
    }
    // fat32.js lays out a whole stick, table included: shift it so that its
    // volume lands on ours, and leave its MBR out.
    const boot = parts[1];
    const shift = boot.offset - fat32.PARTITION_START * SECTOR;
    const geo = fat32.computeGeometry(fat32.PARTITION_START + boot.size / SECTOR);
    await fat32.writeEmptyVolume(async (buf, at) => {
      if (at > 0) await handle.write(buf, 0, buf.length, at + shift);
    }, geo, { label: 'HIFIBOOTA' });
  } finally {
    await handle.close();
  }
  await withOpenFile(file, 'r+', (h) => interact(new FileDisk(h), 2, async (fat) => {
    await fat.promises.writeFile('/config.txt', config);
    await fat.promises.writeFile('/cmdline.txt', 'root=PARTUUID=x\n');
    await fat.promises.mkdir('/overlays');
    for (const o of overlays) await fat.promises.writeFile(`/overlays/${o}.dtbo`, 'dtbo');
    if (marker) await fat.promises.writeFile('/osmium-setup.supported', '1\n');
  }));
  return { parts, size: total * SECTOR };
}

/** Reads files out of the slot-A boot FAT of an image or a written device. */
function readBoot(file, names) {
  return withOpenFile(file, 'r', (h) => interact(new FileDisk(h, true), 2, async (fat) => {
    const out = {};
    for (const n of names) {
      try { out[n] = await fat.promises.readFile(`/${n}`, { encoding: 'utf8' }); } catch (_) { out[n] = null; }
    }
    return out;
  }));
}

module.exports = { makeRpiImage, readBoot, CONFIG };

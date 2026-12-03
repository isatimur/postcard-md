// Front images. A card file may name an image by web address, data URI or file path.
// The HTML stays one self-contained file: local files become data URIs.

import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const WEB = /^https?:\/\/\S+$/i;
const DATA = /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const DRIVE = /^[A-Za-z]:[\\/]/;

/** What kind of reference is this? 'web', 'data', 'file', or null when it is not allowed. */
export function imageKind(src) {
  if (typeof src !== 'string' || !src.trim()) return null;
  if (WEB.test(src)) return 'web';
  if (DATA.test(src)) return 'data';
  if (SCHEME.test(src) && !DRIVE.test(src)) return null;
  return 'file';
}

/** Turn an image reference into something safe to put in src="". Throws with a fix when it cannot. */
export function resolveImage(src, baseDir) {
  const kind = imageKind(src);
  if (!kind) throw new Error(`"front.image" must be a web address (https://...), a data:image URI, or a file path; got "${String(src).slice(0, 40)}"`);
  if (kind !== 'file') return src;
  if (!baseDir) throw new Error(`"front.image" is a file path (${src}); render from the CLI so the file can be read, or use an https:// address`);
  const file = path.resolve(baseDir, src);
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime) throw new Error(`"front.image" ${src}: use a .png, .jpg, .webp, .gif or .svg file`);
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch (e) {
    throw new Error(`"front.image" ${src}: cannot read ${file} (${e.code === 'ENOENT' ? 'no such file' : e.message})`);
  }
  if (buf.length > MAX_IMAGE_BYTES) throw new Error(`"front.image" ${src}: the file is ${(buf.length / 1048576).toFixed(1)} MB; the limit is 15 MB. Resize it first.`);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

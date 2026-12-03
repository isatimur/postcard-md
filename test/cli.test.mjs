// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/postcard-md/scripts/postcard-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'postcard-md.mjs');
const ENGINE = path.join(root, 'skills', 'postcard-md', 'scripts', 'postcard-md.mjs');
const example = path.join(root, 'examples', 'travel-greeting.json');
const withImage = path.join(root, 'examples', 'art-print.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'postcard-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const ok = { front: { headline: 'T' } };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const good = run(['validate', example]);
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { front: { headline: '' }, theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(run(['validate', write('broken.json', '{ "front": ')]).stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  assert.equal(run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(ok))]).status, 0);
  const img = run(['validate', write('img.json', { front: { headline: 'T', image: 'nope.png' } })]);
  assert.equal(img.status, 1);
  assert.match(img.stderr, /no such file/);
});

test('render writes one HTML file; theme, size, bleed, marks and sheet flags apply', () => {
  const out = path.join(tmp, 'out', 'card.html');
  const r = run(['render', example, '--theme', 'swiss', '--size', 'us4x6', '--bleed', '--marks', '--sheet', '2', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme swiss, US 4×6 in, 2 pages.*3 mm bleed, crop marks, 2-up on US Letter/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /face front theme-swiss/);
  assert.match(html, /class="marks"/);
  assert.match(html, /--b:3mm/);
});

test('render reads a local image next to the card file', () => {
  const out = path.join(tmp, 'art.html');
  assert.equal(run(['render', withImage, '--out', out]).status, 0);
  assert.match(fs.readFileSync(out, 'utf8'), /data:image\/svg\+xml;base64,/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.json', ok);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'swiss,riso,gallery', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
});

test('usage errors exit 2; a layout that does not fit exits 1', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--size']).status, 2);
  assert.equal(run(['render', example, '--sheet', '3']).status, 2);
  assert.equal(run(['render', example, '--bleed', '40']).status, 2);
  assert.equal(run(['pdf']).status, 2);
  const tight = run(['render', example, '--sheet', '4', '--sheet-paper', 'a4']);
  assert.equal(tight.status, 1);
  assert.match(tight.stderr, /--sheet-paper a3/);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});

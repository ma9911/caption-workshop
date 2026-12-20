import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {analyze, checkText, convertText, detectFormat, parseLoose, shiftText} from '../src/cli/core.mjs';

const cli = new URL('../cli.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const good = '1\n00:00:01,000 --> 00:00:03,000\nHello\n\n2\n00:00:04,000 --> 00:00:06,000\nWorld\n';
const bad = '1\n00:00:01,000 --> 00:00:01,400\nThis line is far too long to read in such a short time ok\n\n2\n00:00:01,200 --> 00:00:04,000\nFine\n';
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding: 'utf8'});
async function withFiles(files, action) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'caption-cli-'));
  try {
    for (const [name, text] of Object.entries(files)) await writeFile(path.join(dir, name), text);
    return await action(dir);
  } finally { await rm(dir, {recursive: true, force: true}); }
}

test('detectFormat tells VTT (with or without BOM) from SRT', () => {
  assert.equal(detectFormat('WEBVTT\n\n00:01.000 --> 00:02.000\nx'), 'vtt');
  assert.equal(detectFormat('\uFEFFWEBVTT\n'), 'vtt');
  assert.equal(detectFormat(good), 'srt');
});

test('parseLoose keeps overlapping cues that parse() rejects', () => {
  assert.equal(parseLoose(bad).length, 2);
  assert.throws(() => parseLoose('1\n00:00:01,000 --> 00:00:02,000 align:start\nx'), /unsupported/);
});

test('analyze reports every problem with its cue number, and a clean file has none', () => {
  const codes = analyze(parseLoose(bad)).map(issue => `${issue.cue}:${issue.code}`);
  assert.deepEqual(codes, ['1:short', '1:cps', '1:line-length', '2:overlap']);
  assert.deepEqual(analyze(parseLoose(good)), []);
  assert.deepEqual(analyze(parseLoose(bad), {minDuration: 100, maxCps: 1000, maxLineLength: 100}).map(i => i.code), ['overlap']);
});

test('analyze flags too many lines and over-long cues', () => {
  const cues = [{start: 0, end: 9000, text: 'a\nb\nc'}];
  assert.deepEqual(analyze(cues).map(issue => issue.code), ['long', 'lines']);
});

test('checkText, convertText and shiftText keep format and fail atomically', () => {
  assert.deepEqual(checkText(good), {format: 'srt', cues: 2, issues: []});
  const vtt = convertText(good, 'vtt');
  assert.ok(vtt.startsWith('WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000'));
  assert.equal(convertText(vtt, 'srt'), good);
  assert.ok(shiftText(vtt, 500).startsWith('WEBVTT'));
  assert.throws(() => shiftText(good, -1001), /timing/);
  assert.throws(() => convertText(good, 'ass'), /format/);
});

test('CLI exit codes: 0 clean, 1 problems, 2 usage or unreadable input', async () => {
  await withFiles({'good.srt': good, 'bad.srt': bad, 'broken.srt': 'not subtitles'}, dir => {
    assert.equal(run('check', path.join(dir, 'good.srt')).status, 0);
    const report = run('check', path.join(dir, 'bad.srt'));
    assert.equal(report.status, 1);
    assert.match(report.stdout, /cue 2: \[overlap\]/);
    assert.equal(JSON.parse(run('check', path.join(dir, 'bad.srt'), '--format', 'json').stdout).issues.length, 4);
    assert.equal(run('check', path.join(dir, 'broken.srt')).status, 2);
    assert.equal(run('check', path.join(dir, 'missing.srt')).status, 2);
    assert.equal(run('check', path.join(dir, 'good.srt'), '--max-cps', 'x').status, 2);
    assert.equal(run('nope', path.join(dir, 'good.srt')).status, 2);
    assert.equal(run('--help').status, 0);
  });
});

test('CLI shift accepts negative values and convert never overwrites without --force', async () => {
  await withFiles({'a.srt': good}, async dir => {
    const input = path.join(dir, 'a.srt'), output = path.join(dir, 'a.vtt');
    assert.match(run('shift', input, '-1000').stdout, /00:00:00,000 --> 00:00:02,000/);
    assert.equal(run('shift', input, '-1001').status, 2);
    assert.equal(run('convert', input, '--to', 'vtt', '-o', output).status, 0);
    assert.ok((await readFile(output, 'utf8')).startsWith('WEBVTT'));
    assert.equal(run('convert', input, '--to', 'vtt', '-o', output).status, 2);
    assert.equal(run('convert', input, '--to', 'srt', '-o', output, '--force').status, 0);
    assert.equal(run('convert', input, '--to', 'srt', '-o', input, '--force').status, 2);
    assert.equal(await readFile(input, 'utf8'), good);
  });
});

#!/usr/bin/env node
// Caption Workshop command line: check, convert and shift SRT / VTT files without a browser.
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {DEFAULTS, checkText, convertText, describeError, formatReport, shiftText} from './src/cli/core.mjs';

const HELP = `Caption Workshop CLI

Usage:
  node cli.mjs check <file> [--max-cps ${DEFAULTS.maxCps}] [--min-duration ${DEFAULTS.minDuration}] [--max-duration ${DEFAULTS.maxDuration}]
                            [--max-lines ${DEFAULTS.maxLines}] [--max-line-length ${DEFAULTS.maxLineLength}] [--format text|json]
  node cli.mjs convert <file> --to srt|vtt [--out <file>] [--force]
  node cli.mjs shift <file> <milliseconds> [--out <file>] [--force]

check    lists every overlap, timing and readability problem. Exit code 0: none, 1: problems found, 2: error.
convert  writes the other format (to stdout without --out). Never overwrites a file without --force.
shift    moves all cues by a whole number of milliseconds (negative allowed) and keeps the input format.
Durations are in milliseconds; CPS means non-whitespace characters per second.`;

const fail = message => { console.error('caption-workshop: ' + message); process.exitCode = 2; };
const whole = (value, name) => {
  const number = Number(value);
  if (!/^-?\d+$/.test(String(value)) || !Number.isSafeInteger(number)) throw new Error(`${name} must be a whole number`);
  return number;
};

async function emit(text, out, force, input) {
  if (!out) { process.stdout.write(text); return; }
  if (path.resolve(out) === path.resolve(input)) throw new Error('--out must differ from the input file');
  await writeFile(out, text, {flag: force ? 'w' : 'wx'}).catch(error => {
    if (error.code === 'EEXIST') throw new Error(`${out} already exists (use --force to overwrite)`);
    throw error;
  });
}

async function main(argv) {
  const {values, positionals} = parseArgs({
    // a bare negative number (shift -500) would be read as an option: mark it, then unmark it below
    args: argv.map(arg => /^-\d+$/.test(arg) ? '\u0001' + arg : arg), allowPositionals: true,
    options: {
      'max-cps': {type: 'string'}, 'min-duration': {type: 'string'}, 'max-duration': {type: 'string'},
      'max-lines': {type: 'string'}, 'max-line-length': {type: 'string'}, format: {type: 'string'},
      to: {type: 'string'}, out: {type: 'string', short: 'o'}, force: {type: 'boolean'}, help: {type: 'boolean', short: 'h'},
    },
  });
  const [command, file, extra] = positionals.map(value => value.replace(/^\u0001/, ''));
  if (values.help || !command) { console.log(HELP); return; }
  if (!file) throw new Error(`${command} needs an input file`);
  const text = await readFile(file, 'utf8');
  if (command === 'check') {
    const format = values.format ?? 'text';
    if (!['text', 'json'].includes(format)) throw new Error('--format must be text or json');
    const options = {};
    for (const [flag, key] of [['max-cps', 'maxCps'], ['min-duration', 'minDuration'], ['max-duration', 'maxDuration'], ['max-lines', 'maxLines'], ['max-line-length', 'maxLineLength']]) {
      if (values[flag] !== undefined) options[key] = whole(values[flag], '--' + flag);
    }
    const result = checkText(text, options);
    console.log(formatReport(file, result, format));
    process.exitCode = result.issues.length ? 1 : 0;
  } else if (command === 'convert') {
    if (!values.to) throw new Error('convert needs --to srt|vtt');
    await emit(convertText(text, values.to), values.out, values.force, file);
  } else if (command === 'shift') {
    if (extra === undefined) throw new Error('shift needs a number of milliseconds');
    await emit(shiftText(text, whole(extra, 'milliseconds')), values.out, values.force, file);
  } else {
    throw new Error(`unknown command "${command}" (try --help)`);
  }
}

main(process.argv.slice(2)).catch(error => fail(error.code === 'ENOENT' ? `cannot read ${error.path}` : describeError(error)));

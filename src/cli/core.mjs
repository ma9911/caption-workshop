// Command-line logic for Caption Workshop. Pure functions, no I/O, reuses the browser parser.
import {LIMITS, parse, serialize, shift, timestamp, readingSpeed} from '../../public/src/js/subtitles.mjs';

export const DEFAULTS = Object.freeze({maxCps: 20, minDuration: 700, maxDuration: 7000, maxLines: 2, maxLineLength: 42});

export const ERROR_MESSAGES = Object.freeze({
  'file-size': 'File exceeds 2 MB.',
  'cue-count': 'Use 1-5,000 cues.',
  timestamp: 'Invalid timestamp. Use HH:MM:SS,mmm or HH:MM:SS.mmm.',
  unsupported: 'Unsupported block or timing settings. Only plain SRT / VTT cues are supported.',
  timing: 'Cue times must be whole milliseconds, nonnegative, with end after start.',
  overlap: 'Cues overlap or are out of order.',
  'cue-text': 'Cue text must be nonempty, at most 10,000 characters, with no empty lines or control characters.',
  shift: 'The shift must be a whole number of milliseconds.',
  format: 'Format must be srt or vtt.',
});

export const describeError = error => ERROR_MESSAGES[error?.message] || String(error?.message || error);

/** Detects the container format of subtitle text: 'vtt' when it starts with a WEBVTT header, otherwise 'srt'. */
export function detectFormat(text) {
  return text.replace(/^\uFEFF/, '').trimStart().startsWith('WEBVTT') ? 'vtt' : 'srt';
}

/**
 * Lenient parser used for reports: reads the same plain SRT / VTT blocks as parse(), but does not reject
 * overlapping or badly ordered cues, so that every problem can be listed instead of only the first one.
 */
export function parseLoose(input) {
  if (new TextEncoder().encode(input).length > LIMITS.bytes) throw new Error('file-size');
  const trim = value => value.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, '');
  let text = trim(input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  if (text.startsWith('WEBVTT')) {
    if (!/^WEBVTT(?:\n|$)/.test(text)) throw new Error('unsupported');
    text = trim(text.slice(6));
  }
  const blocks = text.split(/\n[ \t]*\n/);
  if (!text || blocks.length > LIMITS.cues) throw new Error('cue-count');
  return blocks.map(block => {
    const lines = block.split('\n');
    if (!lines[0].includes('-->')) lines.shift();
    const match = /^([^ ]+) --> ([^ ]+)$/.exec(lines.shift() || '');
    if (!match) throw new Error('unsupported');
    return {start: timestamp(match[1]), end: timestamp(match[2]), text: lines.join('\n')};
  });
}

/** Lists editorial and structural problems. Each issue: {cue (1-based), code, message}. */
export function analyze(cues, options = {}) {
  const limit = {...DEFAULTS, ...options};
  const issues = [];
  const add = (index, code, message) => issues.push({cue: index + 1, code, message});
  let lastEnd = 0;
  cues.forEach((cue, index) => {
    const duration = cue.end - cue.start;
    if (duration <= 0) add(index, 'timing', 'End is not after start.');
    if (cue.start < lastEnd) add(index, 'overlap', `Starts ${lastEnd - cue.start} ms before the previous cue ends.`);
    lastEnd = Math.max(lastEnd, cue.end);
    if (!cue.text.trim()) add(index, 'empty', 'Cue text is empty.');
    if (duration > 0) {
      if (duration < limit.minDuration) add(index, 'short', `Shown for ${duration} ms (minimum ${limit.minDuration} ms).`);
      if (duration > limit.maxDuration) add(index, 'long', `Shown for ${duration} ms (maximum ${limit.maxDuration} ms).`);
      const cps = readingSpeed(cue);
      if (cps > limit.maxCps) add(index, 'cps', `Reading speed ${cps.toFixed(1)} CPS (maximum ${limit.maxCps}).`);
    }
    const lines = cue.text.split('\n');
    if (lines.length > limit.maxLines) add(index, 'lines', `${lines.length} lines (maximum ${limit.maxLines}).`);
    const widest = Math.max(...lines.map(line => [...line].length));
    if (widest > limit.maxLineLength) add(index, 'line-length', `Longest line has ${widest} characters (maximum ${limit.maxLineLength}).`);
  });
  return issues;
}

/** Checks subtitle text and returns {format, cues, issues}. Throws a coded Error when the text cannot be read. */
export function checkText(text, options = {}) {
  const cues = parseLoose(text);
  return {format: detectFormat(text), cues: cues.length, issues: analyze(cues, options)};
}

/** Converts subtitle text to 'srt' or 'vtt'. The input must be valid (no overlaps). */
export function convertText(text, to) {
  if (!['srt', 'vtt'].includes(to)) throw new Error('format');
  return serialize(parse(text), to);
}

/** Shifts every cue by `milliseconds` and keeps the input format. Fails without output if a cue would become negative. */
export function shiftText(text, milliseconds) {
  return serialize(shift(parse(text), milliseconds), detectFormat(text));
}

export function formatReport(file, result, format = 'text') {
  if (format === 'json') return JSON.stringify({file, format: result.format, cues: result.cues, issues: result.issues}, null, 2);
  const lines = result.issues.map(issue => `${file}: cue ${issue.cue}: [${issue.code}] ${issue.message}`);
  lines.push(`${file}: ${result.cues} cue(s), ${result.issues.length} issue(s).`);
  return lines.join('\n');
}

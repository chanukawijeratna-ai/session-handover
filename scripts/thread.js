#!/usr/bin/env node
// Prints the readable thread (user and Claude messages, no tool output) of a Claude Code session transcript.
// The .jsonl format is internal to Claude Code and changes between versions, so parsing stays tolerant:
// unknown lines and shapes are skipped, never fatal.
//
// Usage: node thread.js <transcript.jsonl | session-id> [--grep <regex>] [--last <n>] [--tools] [--full]

const fs = require('fs');
const path = require('path');
const os = require('os');

const MAX_CHARS = 4000;

function resolveTranscript(arg) {
  if (fs.existsSync(arg)) return arg;
  const root = path.join(os.homedir(), '.claude', 'projects');
  for (const dir of fs.readdirSync(root)) {
    const candidate = path.join(root, dir, `${arg}.jsonl`);
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`No transcript found for "${arg}" under ${root}`);
}

function textOf(content, tools) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((block) => {
      if (block.type === 'text') return block.text;
      if (tools && block.type === 'tool_use') return `[tool ${block.name}] ${JSON.stringify(block.input).slice(0, 300)}`;
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

// The user's decisions also live outside plain user messages: answers to AskUserQuestion come back
// as tool results, and messages typed while Claude works are stored as queued_command attachments.
function answersOf(content, askIds) {
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block.type === 'tool_result' && askIds.has(block.tool_use_id))
    .map((block) => `[answer] ${textOf(block.content, false)}`)
    .join('\n');
}

function readMessages(file, { tools = false } = {}) {
  const messages = [];
  const askIds = new Set();
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const time = entry.timestamp || '';
    if (entry.type === 'attachment' && entry.attachment && entry.attachment.type === 'queued_command') {
      const text = textOf(entry.attachment.prompt, false).trim();
      if (text) messages.push({ who: 'USER (while Claude worked)', time, text });
      continue;
    }
    if ((entry.type !== 'user' && entry.type !== 'assistant') || !entry.message) continue;
    const content = entry.message.content;
    if (entry.type === 'assistant' && Array.isArray(content)) {
      for (const block of content) if (block.type === 'tool_use' && block.name === 'AskUserQuestion') askIds.add(block.id);
    }
    const text = [textOf(content, tools), entry.type === 'user' ? answersOf(content, askIds) : '']
      .filter(Boolean)
      .join('\n')
      .trim();
    if (!text) continue;
    messages.push({ who: entry.type === 'user' ? 'USER' : 'CLAUDE', time, text });
  }
  return messages;
}

function select(messages, { grep, last }) {
  let picked = messages;
  if (grep) {
    const re = new RegExp(grep, 'i');
    picked = picked.filter((m) => re.test(m.text));
  }
  if (last) picked = picked.slice(-last);
  return picked;
}

function format(message, full) {
  const body =
    full || message.text.length <= MAX_CHARS
      ? message.text
      : `${message.text.slice(0, MAX_CHARS)}\n(cut: ${message.text.length - MAX_CHARS} more characters, use --full)`;
  return `--- [${message.time}] ${message.who}\n${body}`;
}

function parseArgs(argv) {
  const opts = { target: null, grep: null, last: null, tools: false, full: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--grep') opts.grep = argv[++i];
    else if (a === '--last') opts.last = Number(argv[++i]);
    else if (a === '--tools') opts.tools = true;
    else if (a === '--full') opts.full = true;
    else if (!opts.target) opts.target = a;
  }
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.target) {
    console.error('Usage: node thread.js <transcript.jsonl | session-id> [--grep <regex>] [--last <n>] [--tools] [--full]');
    process.exit(2);
  }
  try {
    const file = resolveTranscript(opts.target);
    const picked = select(readMessages(file, opts), opts);
    console.log(`${file}\n${picked.length} message(s)\n`);
    for (const m of picked) console.log(format(m, opts.full) + '\n');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { resolveTranscript, readMessages, select, parseArgs };

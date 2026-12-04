const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { readMessages, select, parseArgs, resolveTranscript } = require('./thread');

const lines = [
  { type: 'user', timestamp: 't1', message: { role: 'user', content: 'Fix the login bug' } },
  { type: 'assistant', timestamp: 't2', message: { content: [{ type: 'thinking', thinking: 'hidden' }, { type: 'text', text: 'Looking at auth.ts' }, { type: 'tool_use', name: 'Read', input: { file_path: 'auth.ts' } }] } },
  { type: 'user', timestamp: 't3', message: { content: [{ type: 'tool_result', content: 'file body' }] } },
  { type: 'attachment', foo: 1 },
  { type: 'assistant', timestamp: 't4', message: { content: [{ type: 'text', text: 'Decided to keep JWT expiry at 15 minutes' }] } },
  { type: 'assistant', timestamp: 't5', message: { content: [{ type: 'tool_use', id: 'ask1', name: 'AskUserQuestion', input: {} }] } },
  { type: 'user', timestamp: 't6', message: { content: [{ type: 'tool_result', tool_use_id: 'ask1', content: 'The user answered: "Branch?"="main"' }] } },
  { type: 'attachment', timestamp: 't7', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: 'also keep the repo private' }] } },
];

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'thread-')), 'session.jsonl');
fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\nnot json\n\n');

test('keeps user and Claude text, drops tool results, thinking and unknown lines', () => {
  const msgs = readMessages(file);
  assert.deepStrictEqual(msgs.map((m) => [m.who, m.text]), [
    ['USER', 'Fix the login bug'],
    ['CLAUDE', 'Looking at auth.ts'],
    ['CLAUDE', 'Decided to keep JWT expiry at 15 minutes'],
    ['USER', '[answer] The user answered: "Branch?"="main"'],
    ['USER (while Claude worked)', 'also keep the repo private'],
  ]);
});

test('--tools adds tool calls', () => {
  const msgs = readMessages(file, { tools: true });
  assert.match(msgs[1].text, /\[tool Read\] \{"file_path":"auth.ts"\}/);
});

test('grep is case-insensitive and last keeps the tail', () => {
  const msgs = readMessages(file);
  assert.strictEqual(select(msgs, { grep: 'jwt' }).length, 1);
  assert.deepStrictEqual(select(msgs, { last: 2 }).map((m) => m.time), ['t6', 't7']);
});

test('parses arguments', () => {
  assert.deepStrictEqual(parseArgs(['abc', '--grep', 'x', '--last', '5', '--tools']), {
    target: 'abc', grep: 'x', last: 5, tools: true, full: false,
  });
});

test('an existing path resolves to itself', () => {
  assert.strictEqual(resolveTranscript(file), file);
});

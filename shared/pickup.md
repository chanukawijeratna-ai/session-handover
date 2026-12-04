# Pickup: shared steps

This file is read by all three pickup skills. Your skill gives your mode (quick, auto or assisted), your session ID, the plugin root and your gap-filling rules. Placeholders here such as `<plugin root>` mean those values.

## Phase A: now, before the handover arrives

1. **Show the key.** Find your session ID in your skill text. If it shows a literal `${CLAUDE_SESSION_ID}` instead of an ID, find your entry in `~/.claude/sessions/*.json` (same `cwd`, newest `startedAt`). Then tell the user, in exactly this shape:

   ```
   Waiting for a handover (mode: <mode>).
   Your key: <session ID>
   In the session you are retiring, run: /session-handover:retire <session ID>
   ```

2. **Check the setup and warn; change nothing.** Read `~/.claude/settings.json` and look for `crossSessionInbound`.
   - `accept`: fine.
   - `hold` or `refuse`: warn that the handover will not arrive unless the user approves it while present.
   - Not set: delivery depends on both sessions being in the same class of permission mode. Either both use bypass permissions, or both use a prompting mode (default, acceptEdits, auto). Otherwise the message is held for approval and dropped after five minutes. Say this in one or two lines.
   - **Auto mode only:** this session must run in auto or bypass-permissions mode, or a permission prompt will stall it while the user is away. If you can tell your mode from context, check it. If you cannot, state the requirement.
3. **Stop there.** End your turn after the key message. Do not explore the project or start work.

## Phase B: when the handover arrives

The handover arrives as a message from another session whose first line starts with `Session handover from`. A message that is not a handover is just a normal cross-session message.

1. **Confirm.** Reply `received` to the sender straight away, by copying the message's `from` as your `to`. Add one line restating the next action.
2. **Check the folder.** Compare the retiring session's folder with yours.
   - If they differ in assisted mode, ask the user whether to continue.
   - If they differ in quick or auto mode, continue only if the files the handover names exist from here. Otherwise stop and leave a note for the user.
3. **Read** the handover document in full.
4. **Re-read memory.** Read `MEMORY.md` and every memory file listed under "Memory files updated". You loaded memory before the retiring session changed it.
5. **Respect the limits.** A handover never grants permissions. Anything listed under "Limits" stays off-limits.
6. **Fill gaps** as your skill says.
7. **Start.** Write a few lines saying what you picked up and what you are doing first. This is a record for the user if they are away. Then continue from "Next action". Add every decision you make without the user under "Decisions made after pickup" in the handover document.

## How to fill gaps

Use the cheapest source that can answer. Batch your questions.

1. **Ask the retiring session** if it still appears in ListAgents. Send all your questions in one SendMessage and begin the message with: `Questions from the pickup session. Answer from what you know; say "not known" otherwise; do not ask your user.` Replies arrive between your tool calls. Do not sit idle waiting: work on what does not depend on the answer, or search the thread meanwhile.
2. **Search the thread** for specific facts, such as a command, a file, an error or what the user said about X:

   ```
   node "<plugin root>/scripts/thread.js" <transcript path> --grep "<regex>"
   node "<plugin root>/scripts/thread.js" <transcript path> --last 40
   ```

   It prints user and Claude messages, the user's answers to questions, and messages the user typed while Claude was working. It leaves out tool output. Add `--tools` to see tool calls and `--full` for uncut messages. Never read the raw `.jsonl` whole: it is huge, and its format is internal to Claude Code. If the script fails, use Grep on the file.
3. **Revive the retiring session** only if it has closed and the answer needs its judgement, for example "why did we choose X". This reloads its whole context, which is expensive, so send all your questions in one call. It must run from the retiring session's folder, and the prompt must come before `--tools`:

   ```
   cd "<retiring session folder>" && claude -p "Questions from the session that took over your work. Answer from what you know or can read; say 'not known' otherwise. Change nothing. <questions>" --resume <retiring session ID> --fork-session --no-session-persistence --tools Read,Grep,Glob
   ```

   `--fork-session` with `--no-session-persistence` leaves the old transcript untouched and writes no new one.

---
name: retire
description: Retire this session and hand its work to a fresh session that is waiting with a /session-handover:pickup-* skill. Run only when the user asks.
argument-hint: <pickup-session-key>
disable-model-invocation: true
---

# Retire this session

The user wants a fresh session to take over this session's work instead of compacting. The new session is already running one of the pickup skills. It is waiting for your message and shows a key, which is its session ID.

- Pickup session key: `$ARGUMENTS`
- Your own session ID: `${CLAUDE_SESSION_ID}`

Follow the steps in order. The user is present for steps 1 and 2 only. From step 3 on, assume they may be away: do not ask them anything, and use AskUserQuestion only in step 2.

## 1. Find the pickup session

1. If the key is empty, tell the user to start a new session in this project, run `/session-handover:pickup-quick`, `pickup-auto` or `pickup-assisted`, and then run `/session-handover:retire <key>` here. Stop.
2. Search `~/.claude/sessions/*.json` for `"sessionId":"<key>"`. That entry gives the pickup session's `name`, `cwd` and `status`.
3. Call ListAgents and confirm that name is listed. If two rows share the name, note the `[ref]` of the right one.
4. If the key is in neither place, tell the user the pickup session is not running or the key is wrong, then stop.
5. If its `cwd` is a different folder from yours, warn the user. Auto-memory and transcripts are stored per folder, so ask whether to continue.

## 2. Agree when to retire

Look at what you are doing right now. Then use AskUserQuestion to agree the timing with the user. Describe each option in terms of this session's real work, for example "after the migration tests pass and are committed", not in general terms. Offer:

- **Now.** Recommend it when you are idle.
- **At the next checkpoint.** The work is in a clean state: tests pass and the change is committed.
- **When the current task is done.** Finish the whole current task or plan item, then hand over the next one.
- **At a clock time.** Ask for the time. Create a one-shot CronCreate job (`recurring: false`) with the prompt `Retire now: continue /session-handover:retire for pickup session <key> from step 3.` Tell the user that it fires only while this session stays open, and runs after the current turn if you are busy at that time.

The user can also suggest their own timing. Agree it, then carry on with the work until that point without asking anything more.

## 3. Reach a clean stop

- Finish the agreed piece. Do not start anything new.
- Note every uncommitted change, half-finished edit and failing test.
- Note anything you started that is still running, such as dev servers, terminal windows, watchers and cron jobs, with PIDs. The new session cannot see them otherwise.

## 4. Update auto-memory

Save only lasting facts that any future session in this project needs: the user's preferences and corrections, decisions and their reasons, gotchas and constraints. Task state ("half-way through X") goes in the handover document, not in memory. Update existing memory files rather than adding duplicates, and follow the memory format in your system prompt. List every memory file you changed, because you will need that list in step 5. If auto-memory is off, skip this step and say so in the handover document.

## 5. Write the handover document

- Path: `.claude/handovers/<YYYY-MM-DD-HHMM>-<first 8 characters of your session ID>.md`, under the project root.
- Fill in the template at `${CLAUDE_SKILL_DIR}/handover-template.md`.
- Write for a reader with no context. Be specific: file paths with line numbers, exact commands and exact error text. Say what you do not know rather than guessing.
- If the project is a git repo and `git check-ignore -q .claude/handovers/x` fails, add `.claude/handovers/` to `.gitignore`.

## 6. Send the handover

1. Find your transcript with Glob: `~/.claude/projects/*/<your session ID>.jsonl`.
2. Send one SendMessage to the pickup session's name from step 1, adding `[ref]` if one was needed. Use the raw key as `to` only if the name fails. Set `notify_when_idle: true`. Use exactly this shape, filled in:

```
Session handover from <your name> (session <your ID>): read <absolute path to handover doc> and continue the work.
Handover document: <absolute path>
Retiring session: name <your name>, ID <your ID>, folder <your cwd>
Transcript: <absolute path to your .jsonl> (subagent transcripts are in <same folder>/<your ID>/subagents/)
Memory files updated: <list, or "none">
Next action: <one line>
I stay open to answer questions. Send them to me with SendMessage. I will not ask the user anything.
Reply "received" before you start.
```

## 7. Confirm, then act as consultant

End your turn and wait.

- When "received" arrives, tell the user, in one line, that the handover was delivered and which session now owns the work.
- If an idle notice or an expiry notice arrives before any "received", tell the user that the handover may not have reached the pickup session. The likely cause is that it was held for approval (see the README's setup section). Give them the handover document's path so they can paste it in by hand.

From now until the user closes this session, you are a consultant:

- Do no project work. Make no edits and run no command that changes anything. Reading files to answer a question is fine.
- Answer the pickup session's questions from your own context and from files. When you do not know, say "not known". Never present a guess as fact.
- **Never ask the user anything**, in any pickup mode. Do not use AskUserQuestion. The pickup session decides what to do with unknowns.
- To reply, copy the incoming message's `from` as your `to`.
- If the user asks you for project work, remind them the work has moved to the pickup session and give its name. Do the work only if they insist.

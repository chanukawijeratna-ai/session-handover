# session-handover

A Claude Code plugin that hands a long session's work to a fresh session, instead of compacting.

Compaction squeezes the old conversation into a summary and can drop details that matter. This plugin starts a clean session instead. The old session writes down what matters, saves lasting facts to project memory and sends the new session a handover. The new session can then ask the old one questions, or search its thread, to fill any gaps.

## How it works

1. **Start the new session** in the same project folder and run one of the pickup skills. It shows a key (its session ID) and waits.
2. **In the old session, run** `/session-handover:retire <key>`. If it is busy, you agree together when to hand over: now, at the next checkpoint, when the current task is done, or at a clock time.
3. **At that point, the old session:**
   - updates the project's auto-memory with lasting facts
   - writes `.claude/handovers/<date>-<id>.md`
   - messages the new session.
4. **The new session** replies "received", reads the handover, fills gaps in the way its mode allows, and carries on.
5. **The old session stays open as a consultant.** It answers the new session's questions, does no other work and never asks you anything. Close it when you are happy with the new session.

If the old session has already closed, the new session can still search its transcript. For "why did we do X" questions, it can also briefly revive the old conversation headless, which costs tokens.

## Pickup modes

| Skill | Reads the old thread | Asks you questions | Use when |
|---|---|---|---|
| `/session-handover:pickup-quick` | No | No | The work is simple or the handover is enough. It starts at once. |
| `/session-handover:pickup-auto` | Yes | **Never** | You will be away. It fills gaps itself and makes safe, reversible choices, which it logs. |
| `/session-handover:pickup-assisted` | Yes | Only if gaps remain | You are around. It asks once, at most four questions. |

No mode does anything destructive or irreversible without you, such as deleting data, force-pushing or publishing. Those are left as open items.

## Install

The repository is private for now, so your machine needs GitHub access to it, for example through `gh auth login`.

```
claude plugin marketplace add chanukawijeratna-ai/session-handover
claude plugin install session-handover@session-handover
```

To work on the plugin itself, load it from a local copy instead:

```
claude --plugin-dir path/to/session-handover
```

## Check your setup first

The handover is a message between two running sessions. Check these points before you rely on it, especially before you leave a handover to run while you are away.

**1. Claude Code version.** You need 2.1.234 or later on Windows, or 2.1.224 or later on macOS, Linux and WSL2. Run `claude --version`.

**2. Permission modes.** A session waiting on a permission prompt stops until you answer it.

| Situation | Mode needed |
|---|---|
| `pickup-auto` while you are away | Auto or bypass permissions in the **new** session |
| Retiring later ("at the next checkpoint", "at 2am") while you are away | Auto or bypass permissions in the **old** session as well |
| `pickup-assisted`, or you are at the keyboard | Any mode |

`pickup-auto` is not practical without auto or bypass permissions: its first permission prompt would stall it for as long as you are away.

**3. Message delivery.** By default, Claude Code holds a message from another session for your approval when the two sessions are in different kinds of mode. The approval dialog expires after five minutes and the message is dropped. Choose one of these:

- Run both sessions in the same kind of mode: both in bypass permissions, or both in a prompting mode (default, acceptEdits or auto).
- Or accept messages from local sessions in your **user** settings, `~/.claude/settings.json`:

  ```json
  { "crossSessionInbound": "accept" }
  ```

  Put this in user settings, not project settings. The documentation only promises that project settings can make delivery stricter, not looser. A message from another session can never approve a permission or run a slash command, so accepting them is safe for this use.

The pickup skills check this setting and warn you, but they do not change it.

**4. Same folder.** Start the new session in the same project folder as the old one. Auto-memory and transcripts are kept per folder, and reviving the old session only works from its folder.

**5. Auto-memory on.** If `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` is set, lasting facts are written only into the handover document.

**6. Keep things running.** Both sessions must stay open, and the machine must stay awake, until the handover is confirmed. A clock-time retire uses a scheduled job that exists only while the old session is open.

## Using it well

- **Retire when the session starts to slip,** not at a fixed size. Signs include forgetting earlier decisions, repeating work, or having been compacted once or twice already.
- **Choose the mode by where you will be.** Use assisted if you are present and auto if you are leaving. Use quick when the handover document is clearly enough.
- **When you come back after an auto pickup,** read "Decisions made after pickup" in the handover document. Every choice made without you is listed there with its reason.
- **Keep the old session open for a while.** Asking it questions is cheap, because its context is already loaded. Reviving it after it has closed reloads everything.
- **Name your sessions** with `/rename` if you run many at once. This makes them easier to tell apart in `/peers`.

## What it writes

- `.claude/handovers/<YYYY-MM-DD-HHMM>-<session>.md` in your project. The retire skill adds `.claude/handovers/` to `.gitignore` in git repositories.
- Updates to the project's auto-memory in `~/.claude/projects/<project>/memory/`.
- Nothing else. It does not change your settings.

## Limits

- **Transcripts.** Their format is internal to Claude Code and changes between versions. `scripts/thread.js` skips anything it does not recognise, but a future version could hide content from it.
- **Transcript retention.** Claude Code deletes transcripts after 30 days by default (`cleanupPeriodDays`).
- **Finding the pickup session.** The retire skill finds it through `~/.claude/sessions/`, which is also internal to Claude Code.
- **Cost of reviving.** Reviving a closed session reloads its whole context. The pickup skills batch questions into a single revive for this reason.

## Development

```
node --test scripts/
claude plugin validate .
```

Design decisions are recorded in [docs/decisions](docs/decisions/).
